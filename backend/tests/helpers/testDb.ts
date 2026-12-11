import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/**
 * Creates a unique temporary SQLite file path for isolated integration tests.
 * Uses real file-backed SQLite rather than in-memory storage.
 */
export function createTempDbPath(prefix = 'event-booking-test'): {
  dbPath: string;
  cleanup: () => void;
} {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `${prefix}-`));
  const dbPath = path.join(dir, 'test.db');

  return {
    dbPath,
    cleanup: () => {
      try {
        fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
      } catch {
        // Windows may hold a brief handle lock immediately after closing libSQL files
      }
    }
  };
}
