import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { DbClient } from '../db/database';
import type { AuthTokenPayload, PublicUser, UserRole } from '../types/models';
import {
  BadRequestError,
  ConflictError,
  UnauthorizedError
} from '../utils/errors';

interface UserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  created_at: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface AuthResult {
  token: string;
  user: PublicUser;
}

export class AuthService {
  private readonly db: DbClient;
  private readonly jwtSecret: string;
  private readonly saltRounds: number;

  constructor(db: DbClient, jwtSecret: string, saltRounds = 10) {
    this.db = db;
    this.jwtSecret = jwtSecret;
    this.saltRounds = saltRounds;
  }

  public async register(input: RegisterInput): Promise<AuthResult> {
    const name = typeof input.name === 'string' ? input.name.trim() : '';
    const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
    const password = typeof input.password === 'string' ? input.password : '';

    if (!name) {
      throw new BadRequestError('Name is required');
    }
    if (!email || !EMAIL_REGEX.test(email)) {
      throw new BadRequestError('A valid email address is required');
    }
    if (password.length < 6) {
      throw new BadRequestError('Password must be at least 6 characters long');
    }

    const existing = await this.db.get<{ id: string }>(
      'SELECT id FROM users WHERE email = ?',
      [email]
    );
    if (existing) {
      throw new ConflictError('An account with this email already exists');
    }

    const id = crypto.randomUUID();
    const passwordHash = bcrypt.hashSync(password, this.saltRounds);
    const createdAt = new Date().toISOString();
    const role: UserRole = 'user';

    await this.db.run(
      `INSERT INTO users (id, name, email, password_hash, role, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id, name, email, passwordHash, role, createdAt]
    );

    const user: PublicUser = { id, name, email, role, createdAt };
    const token = this.signToken(user);
    return { token, user };
  }

  public async login(input: LoginInput): Promise<AuthResult> {
    const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
    const password = typeof input.password === 'string' ? input.password : '';

    if (!email || !password) {
      throw new BadRequestError('Email and password are required');
    }

    const row = await this.db.get<UserRow>(
      'SELECT id, name, email, password_hash, role, created_at FROM users WHERE email = ?',
      [email]
    );

    if (!row || !bcrypt.compareSync(password, row.password_hash)) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const user = this.toPublicUser(row);
    const token = this.signToken(user);
    return { token, user };
  }

  public async getUserById(userId: string): Promise<PublicUser | null> {
    const row = await this.db.get<UserRow>(
      'SELECT id, name, email, password_hash, role, created_at FROM users WHERE id = ?',
      [userId]
    );

    return row ? this.toPublicUser(row) : null;
  }

  public verifyToken(token: string): AuthTokenPayload {
    try {
      const decoded = jwt.verify(token, this.jwtSecret) as jwt.JwtPayload;
      if (!decoded || typeof decoded.sub !== 'string' || typeof decoded.email !== 'string') {
        throw new UnauthorizedError('Invalid authentication token');
      }
      const role: UserRole = decoded.role === 'admin' ? 'admin' : 'user';
      return {
        sub: decoded.sub,
        email: decoded.email,
        role
      };
    } catch {
      throw new UnauthorizedError('Invalid or expired authentication token');
    }
  }

  public async ensureUserWithRole(
    name: string,
    email: string,
    password: string,
    role: UserRole
  ): Promise<PublicUser> {
    const normalizedEmail = email.trim().toLowerCase();
    const existing = await this.db.get<UserRow>(
      'SELECT id, name, email, password_hash, role, created_at FROM users WHERE email = ?',
      [normalizedEmail]
    );

    if (existing) {
      return this.toPublicUser(existing);
    }

    const id = crypto.randomUUID();
    const passwordHash = bcrypt.hashSync(password, this.saltRounds);
    const createdAt = new Date().toISOString();

    await this.db.run(
      `INSERT OR IGNORE INTO users (id, name, email, password_hash, role, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id, name.trim(), normalizedEmail, passwordHash, role, createdAt]
    );

    const resolved = await this.db.get<UserRow>(
      'SELECT id, name, email, password_hash, role, created_at FROM users WHERE email = ?',
      [normalizedEmail]
    );
    return resolved
      ? this.toPublicUser(resolved)
      : { id, name: name.trim(), email: normalizedEmail, role, createdAt };
  }

  private signToken(user: PublicUser): string {
    const payload: AuthTokenPayload = {
      sub: user.id,
      email: user.email,
      role: user.role
    };
    return jwt.sign(payload, this.jwtSecret, { expiresIn: '24h' });
  }

  private toPublicUser(row: UserRow): PublicUser {
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role,
      createdAt: row.created_at
    };
  }
}
