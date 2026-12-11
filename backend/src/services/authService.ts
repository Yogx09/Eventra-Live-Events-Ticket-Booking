import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { DatabaseSync } from 'node:sqlite';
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
  private readonly db: DatabaseSync;
  private readonly jwtSecret: string;
  private readonly saltRounds: number;

  constructor(db: DatabaseSync, jwtSecret: string, saltRounds = 10) {
    this.db = db;
    this.jwtSecret = jwtSecret;
    this.saltRounds = saltRounds;
  }

  public register(input: RegisterInput): AuthResult {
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

    const existing = this.db
      .prepare('SELECT id FROM users WHERE email = ?')
      .get(email);
    if (existing) {
      throw new ConflictError('An account with this email already exists');
    }

    const id = crypto.randomUUID();
    const passwordHash = bcrypt.hashSync(password, this.saltRounds);
    const createdAt = new Date().toISOString();
    const role: UserRole = 'user';

    this.db
      .prepare(
        `INSERT INTO users (id, name, email, password_hash, role, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(id, name, email, passwordHash, role, createdAt);

    const user: PublicUser = { id, name, email, role, createdAt };
    const token = this.signToken(user);
    return { token, user };
  }

  public login(input: LoginInput): AuthResult {
    const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
    const password = typeof input.password === 'string' ? input.password : '';

    if (!email || !password) {
      throw new BadRequestError('Email and password are required');
    }

    const row = this.db
      .prepare(
        'SELECT id, name, email, password_hash, role, created_at FROM users WHERE email = ?'
      )
      .get(email) as UserRow | undefined;

    if (!row || !bcrypt.compareSync(password, row.password_hash)) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const user = this.toPublicUser(row);
    const token = this.signToken(user);
    return { token, user };
  }

  public getUserById(userId: string): PublicUser | null {
    const row = this.db
      .prepare('SELECT id, name, email, password_hash, role, created_at FROM users WHERE id = ?')
      .get(userId) as UserRow | undefined;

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

  public ensureUserWithRole(name: string, email: string, password: string, role: UserRole): PublicUser {
    const normalizedEmail = email.trim().toLowerCase();
    const existing = this.db
      .prepare('SELECT id, name, email, password_hash, role, created_at FROM users WHERE email = ?')
      .get(normalizedEmail) as UserRow | undefined;

    if (existing) {
      return this.toPublicUser(existing);
    }

    const id = crypto.randomUUID();
    const passwordHash = bcrypt.hashSync(password, this.saltRounds);
    const createdAt = new Date().toISOString();

    this.db
      .prepare(
        `INSERT INTO users (id, name, email, password_hash, role, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(id, name.trim(), normalizedEmail, passwordHash, role, createdAt);

    return { id, name: name.trim(), email: normalizedEmail, role, createdAt };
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
