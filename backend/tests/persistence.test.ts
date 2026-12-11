import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { seedDatabase } from '../src/db/seed';
import { createTempDbPath } from './helpers/testDb';

describe('Persistence across restarts and idempotent database seeding', () => {
  let dbPath: string;
  let cleanup: () => void;

  beforeEach(() => {
    const temp = createTempDbPath('persist-test');
    dbPath = temp.dbPath;
    cleanup = temp.cleanup;
  });

  afterEach(() => {
    cleanup();
  });

  it('persists users, events, and bookings to disk across separate app instances', async () => {
    const firstInstance = createApp({ dbPath, jwtSecret: 'persist-secret' });
    firstInstance.authService.ensureUserWithRole('Admin', 'admin@persist.com', 'AdminPass1!', 'admin');

    const adminLogin = await request(firstInstance.app)
      .post('/api/auth/login')
      .send({ email: 'admin@persist.com', password: 'AdminPass1!' });
    const adminToken = adminLogin.body.token;

    const eventRes = await request(firstInstance.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'EVT-PERSIST',
        name: 'Persisted Gala',
        venue: 'City Hall',
        category: 'theatre',
        dateTime: new Date(Date.now() + 5 * 86400_000).toISOString(),
        ticketPrice: 110,
        seatsAvailable: 5
      });

    const userReg = await request(firstInstance.app)
      .post('/api/auth/register')
      .send({ name: 'Dana', email: 'dana@persist.com', password: 'UserPass1!' });

    await request(firstInstance.app)
      .post(`/api/events/${eventRes.body.event.id}/book`)
      .set('Authorization', `Bearer ${userReg.body.token}`)
      .send({ tickets: 5 });

    firstInstance.close();

    // Open a brand new app instance pointing at the same SQLite file
    const secondInstance = createApp({ dbPath, jwtSecret: 'persist-secret' });
    try {
      const loginAgain = await request(secondInstance.app)
        .post('/api/auth/login')
        .send({ email: 'dana@persist.com', password: 'UserPass1!' });
      expect(loginAgain.status).toBe(200);

      const eventsAgain = await request(secondInstance.app)
        .get('/api/events')
        .set('Authorization', `Bearer ${loginAgain.body.token}`);
      expect(eventsAgain.body.events).toHaveLength(1);
      expect(eventsAgain.body.events[0].seatsAvailable).toBe(0);

      // Sold out event cannot be booked
      const soldOutBook = await request(secondInstance.app)
        .post(`/api/events/${eventRes.body.event.id}/book`)
        .set('Authorization', `Bearer ${loginAgain.body.token}`)
        .send({ tickets: 1 });
      expect(soldOutBook.status).toBe(400);

      const bookingsAgain = await request(secondInstance.app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${loginAgain.body.token}`);
      expect(bookingsAgain.body.bookings).toHaveLength(1);
      expect(bookingsAgain.body.bookings[0].totalPrice).toBe(550);
    } finally {
      secondInstance.close();
    }
  });

  it('seeds demo users and sample events idempotently', async () => {
    const instance = createApp({ dbPath, jwtSecret: 'seed-secret' });
    try {
      seedDatabase(instance.authService, instance.eventService);
      seedDatabase(instance.authService, instance.eventService);

      const adminLogin = await request(instance.app)
        .post('/api/auth/login')
        .send({ email: 'admin@eventhub.com', password: 'Admin@1234' });
      expect(adminLogin.status).toBe(200);
      expect(adminLogin.body.user.role).toBe('admin');

      const userLogin = await request(instance.app)
        .post('/api/auth/login')
        .send({ email: 'user@eventhub.com', password: 'User@1234' });
      expect(userLogin.status).toBe(200);
      expect(userLogin.body.user.role).toBe('user');

      const eventsRes = await request(instance.app)
        .get('/api/events?includePast=true')
        .set('Authorization', `Bearer ${userLogin.body.token}`);
      expect(eventsRes.status).toBe(200);
      expect(eventsRes.body.events.length).toBeGreaterThanOrEqual(5);
    } finally {
      instance.close();
    }
  });
});
