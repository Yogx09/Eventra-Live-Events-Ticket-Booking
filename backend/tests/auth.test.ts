import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { createTempDbPath } from './helpers/testDb';
import type { Express } from 'express';

describe('Authentication API (/api/auth)', () => {
  let app: Express;
  let closeDb: () => void;
  let cleanup: () => void;

  beforeEach(() => {
    const temp = createTempDbPath('auth-test');
    cleanup = temp.cleanup;
    const instance = createApp({ dbPath: temp.dbPath, jwtSecret: 'test-secret-key' });
    app = instance.app;
    closeDb = instance.close;
  });

  afterEach(() => {
    closeDb();
    cleanup();
  });

  describe('POST /api/auth/register', () => {
    it('registers a new user and returns a JWT token without exposing passwordHash', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Alice Johnson',
          email: 'Alice@Example.com',
          password: 'Password123!'
        });

      expect(res.status).toBe(201);
      expect(res.body.token).toBeTypeOf('string');
      expect(res.body.user).toMatchObject({
        name: 'Alice Johnson',
        email: 'alice@example.com',
        role: 'user'
      });
      expect(res.body.user.id).toBeTypeOf('string');
      expect(res.body.user.passwordHash).toBeUndefined();
      expect(res.body.user.password).toBeUndefined();
    });

    it('rejects duplicate email registration (case-insensitive)', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'Password123!'
      });

      const dup = await request(app).post('/api/auth/register').send({
        name: 'Alice Two',
        email: 'ALICE@example.com',
        password: 'Password123!'
      });

      expect(dup.status).toBe(409);
      expect(dup.body.error).toMatch(/already/i);
    });

    it('rejects invalid input (missing name, invalid email, short password)', async () => {
      const missingName = await request(app).post('/api/auth/register').send({
        name: '   ',
        email: 'valid@example.com',
        password: 'Password123!'
      });
      expect(missingName.status).toBe(400);

      const badEmail = await request(app).post('/api/auth/register').send({
        name: 'Bob',
        email: 'not-an-email',
        password: 'Password123!'
      });
      expect(badEmail.status).toBe(400);

      const shortPass = await request(app).post('/api/auth/register').send({
        name: 'Bob',
        email: 'bob@example.com',
        password: '123'
      });
      expect(shortPass.status).toBe(400);
    });

    it('forces role to user even if client passes role admin', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Sneaky User',
        email: 'sneaky@example.com',
        password: 'Password123!',
        role: 'admin'
      });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('user');
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Bob Smith',
        email: 'bob@example.com',
        password: 'SecretPassword1!'
      });
    });

    it('authenticates an existing user and returns a valid JWT', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'BOB@example.com',
        password: 'SecretPassword1!'
      });

      expect(res.status).toBe(200);
      expect(res.body.token).toBeTypeOf('string');
      expect(res.body.user).toMatchObject({
        name: 'Bob Smith',
        email: 'bob@example.com',
        role: 'user'
      });
      expect(res.body.user.passwordHash).toBeUndefined();
    });

    it('rejects wrong password with 401', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'bob@example.com',
        password: 'WrongPassword!'
      });

      expect(res.status).toBe(401);
      expect(res.body.error).toBeTypeOf('string');
    });

    it('rejects non-existent email with 401', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'nobody@example.com',
        password: 'SecretPassword1!'
      });

      expect(res.status).toBe(401);
    });

    it('rejects missing credentials with 400', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'bob@example.com'
      });

      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/auth/me', () => {
    it('returns authenticated user profile for valid bearer token', async () => {
      const reg = await request(app).post('/api/auth/register').send({
        name: 'Charlie',
        email: 'charlie@example.com',
        password: 'Password123!'
      });

      const me = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${reg.body.token}`);

      expect(me.status).toBe(200);
      expect(me.body.user).toMatchObject({
        id: reg.body.user.id,
        name: 'Charlie',
        email: 'charlie@example.com',
        role: 'user'
      });
    });

    it('returns 401 when authorization header is missing or invalid', async () => {
      const noHeader = await request(app).get('/api/auth/me');
      expect(noHeader.status).toBe(401);

      const badToken = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid.jwt.token');
      expect(badToken.status).toBe(401);
    });
  });
});
