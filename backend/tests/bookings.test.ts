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

describe('Bookings and Seat Management API', () => {
  let app: Express;
  let closeDb: () => void;
  let cleanup: () => void;
  let adminToken: string;
  let aliceToken: string;
  let bobToken: string;
  let upcomingEventId: string;
  let pastEventId: string;

  beforeEach(async () => {
    const temp = createTempDbPath('bookings-test');
    cleanup = temp.cleanup;
    const instance = createApp({ dbPath: temp.dbPath, jwtSecret: 'test-secret-key' });
    app = instance.app;
    closeDb = instance.close;

    await instance.authService.ensureUserWithRole('Admin', 'admin@test.com', 'AdminPass123!', 'admin');
    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@test.com',
      password: 'AdminPass123!'
    });
    adminToken = adminLogin.body.token;

    const aliceReg = await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@test.com',
      password: 'UserPass123!'
    });
    aliceToken = aliceReg.body.token;

    const bobReg = await request(app).post('/api/auth/register').send({
      name: 'Bob',
      email: 'bob@test.com',
      password: 'UserPass123!'
    });
    bobToken = bobReg.body.token;

    const upcomingRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'EVT-LIVE-1',
        name: 'Jazz Evening',
        venue: 'Blue Note Hall',
        category: 'concert',
        dateTime: futureIso(7),
        ticketPrice: 49.99,
        seatsAvailable: 10
      });
    upcomingEventId = upcomingRes.body.event.id;

    const pastRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'EVT-OLD-1',
        name: 'Yesterday Keynote',
        venue: 'Expo Room',
        category: 'conference',
        dateTime: pastIso(1),
        ticketPrice: 30,
        seatsAvailable: 25
      });
    pastEventId = pastRes.body.event.id;
  });

  afterEach(() => {
    closeDb();
    cleanup();
  });

  describe('POST /api/events/:id/book', () => {
    it('books tickets atomically, computes totalPrice at booking time, and decrements seatsAvailable', async () => {
      const bookRes = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 3 });

      expect(bookRes.status).toBe(201);
      expect(bookRes.body.booking).toMatchObject({
        eventId: upcomingEventId,
        tickets: 3,
        totalPrice: 149.97,
        status: 'confirmed'
      });
      expect(bookRes.body.booking.bookedAt).toBeTypeOf('string');
      expect(bookRes.body.event.seatsAvailable).toBe(7);

      // Even if admin updates ticketPrice later, existing booking totalPrice remains unchanged
      await request(app)
        .put(`/api/events/${upcomingEventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticketPrice: 99.99 });

      const myBookings = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(myBookings.status).toBe(200);
      expect(myBookings.body.bookings).toHaveLength(1);
      expect(myBookings.body.bookings[0].totalPrice).toBe(149.97);
    });

    it('rejects invalid ticket counts (0, negative, decimal, non-number, or exceeding seats) without changing seatsAvailable', async () => {
      const invalidPayloads = [
        { tickets: 0 },
        { tickets: -2 },
        { tickets: 1.5 },
        { tickets: '2' },
        { tickets: 11 },
        {}
      ];

      for (const payload of invalidPayloads) {
        const res = await request(app)
          .post(`/api/events/${upcomingEventId}/book`)
          .set('Authorization', `Bearer ${aliceToken}`)
          .send(payload);
        expect(res.status).toBe(400);
      }

      const eventsRes = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${aliceToken}`);
      const event = eventsRes.body.events.find((e: { id: string }) => e.id === upcomingEventId);
      expect(event.seatsAvailable).toBe(10);
    });

    it('rejects booking for past events', async () => {
      const res = await request(app)
        .post(`/api/events/${pastEventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/past|started/i);
    });

    it('requires authentication and returns 404 for unknown event', async () => {
      const unauth = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .send({ tickets: 1 });
      expect(unauth.status).toBe(401);

      const missing = await request(app)
        .post('/api/events/non-existent-id/book')
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 1 });
      expect(missing.status).toBe(404);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('allows admin to add seats and rejects non-admin or invalid seat counts', async () => {
      const nonAdmin = await request(app)
        .post(`/api/events/${upcomingEventId}/add-seats`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ seats: 50 });
      expect(nonAdmin.status).toBe(403);

      const invalid = await request(app)
        .post(`/api/events/${upcomingEventId}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 0 });
      expect(invalid.status).toBe(400);

      const ok = await request(app)
        .post(`/api/events/${upcomingEventId}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });
      expect(ok.status).toBe(200);
      expect(ok.body.event.seatsAvailable).toBe(60);
    });
  });

  describe('GET /api/bookings/me and POST /api/bookings/:id/cancel', () => {
    it('returns only the authenticated user bookings with event metadata', async () => {
      await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 });

      await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${bobToken}`)
        .send({ tickets: 4 });

      const aliceRes = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(aliceRes.status).toBe(200);
      expect(aliceRes.body.bookings).toHaveLength(1);
      expect(aliceRes.body.bookings[0].tickets).toBe(2);
      expect(aliceRes.body.bookings[0].event.eventCode).toBe('EVT-LIVE-1');
    });

    it('allows only the booking owner to cancel before event starts, restores seats, and blocks double cancel', async () => {
      const bookRes = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 4 });
      const bookingId = bookRes.body.booking.id;

      // Another user cannot cancel Alice's booking
      const bobCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${bobToken}`);
      expect(bobCancel.status).toBe(403);

      // Admin who didn't make the booking also cannot cancel Alice's booking
      const adminCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(adminCancel.status).toBe(403);

      // Owner cancels successfully
      const aliceCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(aliceCancel.status).toBe(200);
      expect(aliceCancel.body.booking.status).toBe('cancelled');
      expect(aliceCancel.body.event.seatsAvailable).toBe(10);

      // Cannot cancel twice
      const secondCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(secondCancel.status).toBe(409);
      expect(secondCancel.body.error).toMatch(/already/i);
    });

    it('prevents cancelling a booking after the event has already started', async () => {
      // Create an event starting very soon (1 second from now), book it, then move event dateTime to past
      const soonRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-SOON',
          name: 'Starting Soon',
          venue: 'Club',
          category: 'concert',
          dateTime: futureIso(1),
          ticketPrice: 25,
          seatsAvailable: 10
        });
      const soonEventId = soonRes.body.event.id;

      const bookRes = await request(app)
        .post(`/api/events/${soonEventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 });
      const bookingId = bookRes.body.booking.id;

      // Simulate time passing by updating event dateTime into the past
      await request(app)
        .put(`/api/events/${soonEventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ dateTime: pastIso(1) });

      const cancelLate = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(cancelLate.status).toBe(400);
      expect(cancelLate.body.error).toMatch(/started|past/i);
    });
  });
});
