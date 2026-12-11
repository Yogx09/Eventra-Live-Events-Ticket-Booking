import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { createTempDbPath } from './helpers/testDb';
import type { Express } from 'express';

function futureIso(daysFromNow: number): string {
  return new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();
}

function pastIso(daysAgo: number): string {
  return new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();
}

describe('Events API (/api/events)', () => {
  let app: Express;
  let closeDb: () => void;
  let cleanup: () => void;
  let adminToken: string;
  let userToken: string;

  beforeEach(async () => {
    const temp = createTempDbPath('events-test');
    cleanup = temp.cleanup;
    const instance = createApp({ dbPath: temp.dbPath, jwtSecret: 'test-secret-key' });
    app = instance.app;
    closeDb = instance.close;

    await instance.authService.ensureUserWithRole('Admin User', 'admin@test.com', 'AdminPass123!', 'admin');
    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@test.com',
      password: 'AdminPass123!'
    });
    adminToken = adminLogin.body.token;

    const userReg = await request(app).post('/api/auth/register').send({
      name: 'Regular User',
      email: 'user@test.com',
      password: 'UserPass123!'
    });
    userToken = userReg.body.token;
  });

  afterEach(() => {
    closeDb();
    cleanup();
  });

  describe('Access control', () => {
    it('rejects unauthenticated requests to protected event endpoints with 401', async () => {
      expect((await request(app).get('/api/events')).status).toBe(401);
      expect((await request(app).get('/api/events/search?name=rock')).status).toBe(401);
      expect((await request(app).post('/api/events').send({})).status).toBe(401);
      expect((await request(app).put('/api/events/123').send({})).status).toBe(401);
      expect((await request(app).delete('/api/events/123')).status).toBe(401);
    });

    it('rejects non-admin users from creating, updating, or deleting events with 403', async () => {
      const createRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          eventCode: 'EVT-001',
          name: 'Rock Night',
          venue: 'Arena',
          category: 'concert',
          dateTime: futureIso(10),
          ticketPrice: 50,
          seatsAvailable: 100
        });
      expect(createRes.status).toBe(403);

      const updateRes = await request(app)
        .put('/api/events/some-id')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Hacked' });
      expect(updateRes.status).toBe(403);

      const deleteRes = await request(app)
        .delete('/api/events/some-id')
        .set('Authorization', `Bearer ${userToken}`);
      expect(deleteRes.status).toBe(403);
    });
  });

  describe('POST /api/events', () => {
    it('allows admin to create an event and enforces unique eventCode', async () => {
      const payload = {
        eventCode: 'EVT-CONF-2026',
        name: 'TypeScript Summit',
        venue: 'Grand Hall',
        category: 'conference',
        dateTime: futureIso(15),
        ticketPrice: 120,
        seatsAvailable: 250
      };

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);

      expect(res.status).toBe(201);
      expect(res.body.event).toMatchObject({
        eventCode: 'EVT-CONF-2026',
        name: 'TypeScript Summit',
        venue: 'Grand Hall',
        category: 'conference',
        ticketPrice: 120,
        seatsAvailable: 250
      });
      expect(res.body.event.id).toBeTypeOf('string');

      const duplicate = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          ...payload,
          eventCode: 'evt-conf-2026',
          name: 'Duplicate Event'
        });

      expect(duplicate.status).toBe(409);
      expect(duplicate.body.error).toMatch(/code/i);
    });

    it('rejects negative prices, non-integer seats, or invalid dateTime with 400', async () => {
      const badPrice = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-BAD-1',
          name: 'Bad Price',
          venue: 'Hall',
          category: 'concert',
          dateTime: futureIso(5),
          ticketPrice: -10,
          seatsAvailable: 10
        });
      expect(badPrice.status).toBe(400);

      const badSeats = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-BAD-2',
          name: 'Bad Seats',
          venue: 'Hall',
          category: 'concert',
          dateTime: futureIso(5),
          ticketPrice: 10,
          seatsAvailable: 5.5
        });
      expect(badSeats.status).toBe(400);

      const badDate = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-BAD-3',
          name: 'Bad Date',
          venue: 'Hall',
          category: 'concert',
          dateTime: 'not-a-date',
          ticketPrice: 10,
          seatsAvailable: 10
        });
      expect(badDate.status).toBe(400);
    });
  });

  describe('GET /api/events and GET /api/events/search', () => {
    beforeEach(async () => {
      const events = [
        {
          eventCode: 'EVT-PAST',
          name: 'Past Symphony',
          venue: 'Old Opera House',
          category: 'concert',
          dateTime: pastIso(2),
          ticketPrice: 40,
          seatsAvailable: 20
        },
        {
          eventCode: 'EVT-ROCK',
          name: 'Midnight Rock Live',
          venue: 'Madison Arena',
          category: 'concert',
          dateTime: futureIso(5),
          ticketPrice: 75,
          seatsAvailable: 100
        },
        {
          eventCode: 'EVT-TECH',
          name: 'Cloud Engineering Conf',
          venue: 'Tech Convention Center',
          category: 'conference',
          dateTime: futureIso(12),
          ticketPrice: 200,
          seatsAvailable: 300
        },
        {
          eventCode: 'EVT-SPORT',
          name: 'Championship Finals',
          venue: 'National Stadium',
          category: 'sports',
          dateTime: futureIso(20),
          ticketPrice: 150,
          seatsAvailable: 500
        }
      ];

      for (const evt of events) {
        await request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(evt);
      }
    });

    it('lists only upcoming events sorted chronologically by default', async () => {
      const res = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(3);
      expect(res.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'EVT-ROCK',
        'EVT-TECH',
        'EVT-SPORT'
      ]);
    });

    it('filters events by name, venue, category, price range, and date range', async () => {
      const byName = await request(app)
        .get('/api/events/search?name=rock')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byName.status).toBe(200);
      expect(byName.body.events).toHaveLength(1);
      expect(byName.body.events[0].eventCode).toBe('EVT-ROCK');

      const byVenue = await request(app)
        .get('/api/events/search?venue=stadium')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byVenue.status).toBe(200);
      expect(byVenue.body.events).toHaveLength(1);
      expect(byVenue.body.events[0].eventCode).toBe('EVT-SPORT');

      const byCategory = await request(app)
        .get('/api/events/search?category=CONFERENCE')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byCategory.status).toBe(200);
      expect(byCategory.body.events).toHaveLength(1);
      expect(byCategory.body.events[0].eventCode).toBe('EVT-TECH');

      const byPrice = await request(app)
        .get('/api/events/search?minPrice=100&maxPrice=180')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byPrice.status).toBe(200);
      expect(byPrice.body.events).toHaveLength(1);
      expect(byPrice.body.events[0].eventCode).toBe('EVT-SPORT');

      const start = futureIso(3);
      const end = futureIso(14);
      const byDate = await request(app)
        .get(`/api/events/search?startDate=${encodeURIComponent(start)}&endDate=${encodeURIComponent(end)}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(byDate.status).toBe(200);
      expect(byDate.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'EVT-ROCK',
        'EVT-TECH'
      ]);
    });
  });

  describe('PUT /api/events/:id and DELETE /api/events/:id', () => {
    let eventId: string;
    let secondEventId: string;

    beforeEach(async () => {
      const res1 = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-EDIT-1',
          name: 'Original Show',
          venue: 'Main Theatre',
          category: 'theatre',
          dateTime: futureIso(8),
          ticketPrice: 60,
          seatsAvailable: 80
        });
      eventId = res1.body.event.id;

      const res2 = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-EDIT-2',
          name: 'Second Show',
          venue: 'Side Theatre',
          category: 'theatre',
          dateTime: futureIso(9),
          ticketPrice: 70,
          seatsAvailable: 90
        });
      secondEventId = res2.body.event.id;
    });

    it('updates event details while allowing same eventCode and rejecting conflicting codes', async () => {
      const updateSelf = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-EDIT-1',
          name: 'Updated Show Title',
          ticketPrice: 85
        });

      expect(updateSelf.status).toBe(200);
      expect(updateSelf.body.event.name).toBe('Updated Show Title');
      expect(updateSelf.body.event.ticketPrice).toBe(85);

      const conflict = await request(app)
        .put(`/api/events/${secondEventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'evt-edit-1' });

      expect(conflict.status).toBe(409);
      expect(conflict.body.error).toMatch(/code/i);
    });

    it('deletes an event and returns 404 when event does not exist', async () => {
      const del = await request(app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(del.status).toBe(200);

      const delMissing = await request(app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(delMissing.status).toBe(404);
    });
  });
});
