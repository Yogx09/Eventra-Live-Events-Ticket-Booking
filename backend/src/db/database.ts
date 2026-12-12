import fs from 'node:fs';
import path from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { createClient, type Client, type InValue, type Transaction } from '@libsql/client';

export type SqlValue = string | number | bigint | Uint8Array | null;

export interface DbRunResult {
  changes: number;
}

export interface DbQueryExecutor {
  get<T = Record<string, unknown>>(sql: string, params?: SqlValue[]): Promise<T | undefined>;
  all<T = Record<string, unknown>>(sql: string, params?: SqlValue[]): Promise<T[]>;
  run(sql: string, params?: SqlValue[]): Promise<DbRunResult>;
  exec(sql: string): Promise<void>;
}

export interface DbClient extends DbQueryExecutor {
  readonly mode: 'sqlite' | 'turso';
  ensureReady(): Promise<void>;
  transaction<T>(work: (tx: DbQueryExecutor) => Promise<T>): Promise<T>;
  close(): void;
}

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('user', 'admin')) DEFAULT 'user',
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS events (
    id TEXT PRIMARY KEY,
    event_code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    venue TEXT NOT NULL,
    category TEXT NOT NULL,
    date_time TEXT NOT NULL,
    ticket_price REAL NOT NULL CHECK(ticket_price >= 0),
    seats_available INTEGER NOT NULL CHECK(seats_available >= 0),
    status TEXT NOT NULL CHECK(status IN ('on_sale', 'coming_soon')) DEFAULT 'on_sale',
    on_sale_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS bookings (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    event_id TEXT NOT NULL,
    tickets INTEGER NOT NULL CHECK(tickets >= 1),
    total_price REAL NOT NULL CHECK(total_price >= 0),
    booked_at TEXT NOT NULL,
    status TEXT NOT NULL CHECK(status IN ('confirmed', 'cancelled')) DEFAULT 'confirmed',
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS interests (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    event_id TEXT NOT NULL,
    reminder_offset TEXT NOT NULL CHECK(reminder_offset IN ('1h', '24h', '3d', '7d')) DEFAULT '24h',
    created_at TEXT NOT NULL,
    UNIQUE(user_id, event_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
  )`,
  'CREATE INDEX IF NOT EXISTS idx_events_date_time ON events(date_time)',
  'CREATE INDEX IF NOT EXISTS idx_events_category ON events(category)',
  'CREATE INDEX IF NOT EXISTS idx_bookings_user_id ON bookings(user_id)',
  'CREATE INDEX IF NOT EXISTS idx_bookings_event_id ON bookings(event_id)',
  'CREATE INDEX IF NOT EXISTS idx_interests_user_id ON interests(user_id)'
];

const MIGRATION_STATEMENTS = [
  "ALTER TABLE events ADD COLUMN status TEXT NOT NULL DEFAULT 'on_sale'",
  'ALTER TABLE events ADD COLUMN on_sale_at TEXT'
];

/**
 * Local file-backed SQLite client powered by Node's built-in node:sqlite module
 * (loaded lazily so Vercel runtimes configured with Turso never require node:sqlite).
 */
export class SqliteFileDbClient implements DbClient {
  public readonly mode = 'sqlite' as const;
  private readonly raw: DatabaseSync;
  private txChain: Promise<void> = Promise.resolve();

  constructor(dbPath: string) {
    if (!dbPath || dbPath === ':memory:') {
      throw new Error('In-memory SQLite databases are not permitted; provide a file path.');
    }

    const resolvedPath = path.resolve(dbPath);
    fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });

    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const sqlite = require('node:sqlite') as typeof import('node:sqlite');
    this.raw = new sqlite.DatabaseSync(resolvedPath);
    this.raw.exec('PRAGMA foreign_keys = ON;');
    this.raw.exec('PRAGMA journal_mode = WAL;');
    this.raw.exec(SCHEMA_STATEMENTS.join(';\n') + ';');
    for (const stmt of MIGRATION_STATEMENTS) {
      try {
        this.raw.exec(stmt);
      } catch {
        // Ignore when column already exists
      }
    }
  }

  public async ensureReady(): Promise<void> {
    // Tables and pragmas are initialized synchronously on open
  }

  public async get<T = Record<string, unknown>>(
    sql: string,
    params: SqlValue[] = []
  ): Promise<T | undefined> {
    return this.raw.prepare(sql).get(...params) as T | undefined;
  }

  public async all<T = Record<string, unknown>>(
    sql: string,
    params: SqlValue[] = []
  ): Promise<T[]> {
    return this.raw.prepare(sql).all(...params) as unknown as T[];
  }

  public async run(sql: string, params: SqlValue[] = []): Promise<DbRunResult> {
    const res = this.raw.prepare(sql).run(...params);
    return { changes: Number(res.changes) };
  }

  public async exec(sql: string): Promise<void> {
    this.raw.exec(sql);
  }

  public async transaction<T>(work: (tx: DbQueryExecutor) => Promise<T>): Promise<T> {
    const prev = this.txChain;
    let release!: () => void;
    this.txChain = new Promise<void>((resolve) => {
      release = resolve;
    });
    await prev;
    try {
      this.raw.exec('BEGIN IMMEDIATE');
      try {
        const result = await work(this);
        this.raw.exec('COMMIT');
        return result;
      } catch (err) {
        try {
          this.raw.exec('ROLLBACK');
        } catch {
          // Ignore rollback errors if connection already rolled back
        }
        throw err;
      }
    } finally {
      release();
    }
  }

  public close(): void {
    this.raw.close();
  }
}

function toLibsqlExecutor(runner: Pick<Client | Transaction, 'execute' | 'executeMultiple'>): DbQueryExecutor {
  return {
    async get<T = Record<string, unknown>>(sql: string, params: SqlValue[] = []): Promise<T | undefined> {
      const res = await runner.execute({ sql, args: params as InValue[] });
      return res.rows[0] as unknown as T | undefined;
    },
    async all<T = Record<string, unknown>>(sql: string, params: SqlValue[] = []): Promise<T[]> {
      const res = await runner.execute({ sql, args: params as InValue[] });
      return res.rows as unknown as T[];
    },
    async run(sql: string, params: SqlValue[] = []): Promise<DbRunResult> {
      const res = await runner.execute({ sql, args: params as InValue[] });
      return { changes: Number(res.rowsAffected) };
    },
    async exec(sql: string): Promise<void> {
      await runner.executeMultiple(sql);
    }
  };
}

/**
 * Cloud-persistent SQLite client powered by Turso (@libsql/client) for serverless deployments.
 */
export class TursoDbClient implements DbClient {
  public readonly mode = 'turso' as const;
  private readonly client: Client;
  private readonly baseExec: DbQueryExecutor;
  private readyPromise: Promise<void> | null = null;

  constructor(url: string, authToken?: string) {
    if (!url.trim()) {
      throw new Error('Turso database URL is required');
    }
    this.client = createClient({
      url: url.trim(),
      authToken: authToken?.trim() || undefined
    });
    this.baseExec = toLibsqlExecutor(this.client);
  }

  public async ensureReady(): Promise<void> {
    if (!this.readyPromise) {
      this.readyPromise = (async () => {
        try {
          await this.client.execute('PRAGMA foreign_keys = ON');
          for (const stmt of SCHEMA_STATEMENTS) {
            await this.client.execute(stmt);
          }
          for (const stmt of MIGRATION_STATEMENTS) {
            try {
              await this.client.execute(stmt);
            } catch {
              // Ignore when column already exists
            }
          }
        } catch (err) {
          this.readyPromise = null;
          throw err;
        }
      })();
    }
    await this.readyPromise;
  }

  public async get<T = Record<string, unknown>>(
    sql: string,
    params: SqlValue[] = []
  ): Promise<T | undefined> {
    await this.ensureReady();
    return this.baseExec.get<T>(sql, params);
  }

  public async all<T = Record<string, unknown>>(
    sql: string,
    params: SqlValue[] = []
  ): Promise<T[]> {
    await this.ensureReady();
    return this.baseExec.all<T>(sql, params);
  }

  public async run(sql: string, params: SqlValue[] = []): Promise<DbRunResult> {
    await this.ensureReady();
    return this.baseExec.run(sql, params);
  }

  public async exec(sql: string): Promise<void> {
    await this.ensureReady();
    return this.baseExec.exec(sql);
  }

  public async transaction<T>(work: (tx: DbQueryExecutor) => Promise<T>): Promise<T> {
    await this.ensureReady();
    const tx = await this.client.transaction('write');
    try {
      const result = await work(toLibsqlExecutor(tx));
      await tx.commit();
      return result;
    } catch (err) {
      try {
        await tx.rollback();
      } catch {
        // Ignore rollback errors if transaction already closed
      }
      throw err;
    }
  }

  public close(): void {
    this.client.close();
  }
}

export interface DatabaseOptions {
  dbPath?: string;
  tursoUrl?: string;
  tursoAuthToken?: string;
}

export function createDatabaseClient(options: DatabaseOptions): DbClient {
  if (options.tursoUrl) {
    return new TursoDbClient(options.tursoUrl, options.tursoAuthToken);
  }
  if (!options.dbPath) {
    throw new Error('Either dbPath or tursoUrl must be provided');
  }
  return new SqliteFileDbClient(options.dbPath);
}
