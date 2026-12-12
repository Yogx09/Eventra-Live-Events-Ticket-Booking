import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp, type AppInstance } from '../src/app';
import { createTempDbPath } from './helpers/testDb';

describe('Interested Events & Reminders API', () => {
  let instance: AppInstance;
  let cleanup: () => void;
  let adminToken: string;
  let userToken: string;
  let otherUserToken: string;
  let futureEventId: string;

  beforeEach(async () => {
    const temp = createTempDbPath('interests-test');
    cleanup = temp.cleanup;
    instance = createApp({ dbPath: temp.dbPath, jwtSecret: 'interests-secret' });

    await instance.authService.ensureUserWithRole(
      'Admin User',
      'admin@test.com',
      'AdminPass1!',
      'admin'
    );
    const adminLogin = await request(instance.app)
      .post('/api/auth/login')
      .send({ email: 'admin@test.com', password: 'AdminPass1!' });
    adminToken = adminLogin.body.token as string;

    const evtRes = await request(instance.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'INT-2026-01',
        name: 'Midnight Jazz Showcase',
        venue: 'Blue Note Hall',
        category: 'concert',
        dateTime: new Date(Date.now() + 7 * 86400_000).toISOString(),
        ticketPrice: 75,
        seatsAvailable: 60
      });
    futureEventId = evtRes.body.event.id as string;

    const u1 = await request(instance.app)
      .post('/api/auth/register')
      .send({ name: 'Maya', email: 'maya@test.com', password: 'UserPass1!' });
    userToken = u1.body.token as string;

    const u2 = await request(instance.app)
      .post('/api/auth/register')
      .send({ name: 'Liam', email: 'liam@test.com', password: 'UserPass1!' });
    otherUserToken = u2.body.token as string;
  });

  afterEach(() => {
    instance.close();
    cleanup();
  });

  it('requires authentication on interest endpoints', async () => {
    const listRes = await request(instance.app).get('/api/interests/me');
    expect(listRes.status).toBe(401);

    const markRes = await request(instance.app).post(`/api/events/${futureEventId}/interest`);
    expect(markRes.status).toBe(401);
  });

  it('marks an event as interested with default or custom reminderOffset and updates idempotently', async () => {
    const markRes = await request(instance.app)
      .post(`/api/events/${futureEventId}/interest`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({});

    expect(markRes.status).toBe(200);
    expect(markRes.body.interest.eventId).toBe(futureEventId);
    expect(markRes.body.interest.reminderOffset).toBe('24h');
    expect(markRes.body.interest.event.name).toBe('Midnight Jazz Showcase');

    // Update reminder timing to 3d idempotently
    const updateRes = await request(instance.app)
      .post(`/api/events/${futureEventId}/interest`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ reminderOffset: '3d' });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.interest.reminderOffset).toBe('3d');

    // Only owner sees their interested list
    const myRes = await request(instance.app)
      .get('/api/interests/me')
      .set('Authorization', `Bearer ${userToken}`);
    expect(myRes.status).toBe(200);
    expect(myRes.body.interests).toHaveLength(1);
    expect(myRes.body.interests[0].reminderOffset).toBe('3d');

    const otherRes = await request(instance.app)
      .get('/api/interests/me')
      .set('Authorization', `Bearer ${otherUserToken}`);
    expect(otherRes.status).toBe(200);
    expect(otherRes.body.interests).toHaveLength(0);
  });

  it('rejects invalid reminderOffset and unknown event ids', async () => {
    const badOffset = await request(instance.app)
      .post(`/api/events/${futureEventId}/interest`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ reminderOffset: '99y' });
    expect(badOffset.status).toBe(400);

    const missingEvt = await request(instance.app)
      .post('/api/events/non-existent-id/interest')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ reminderOffset: '1h' });
    expect(missingEvt.status).toBe(404);
  });

  it('removes an interested event cleanly', async () => {
    await request(instance.app)
      .post(`/api/events/${futureEventId}/interest`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ reminderOffset: '1h' });

    const delRes = await request(instance.app)
      .delete(`/api/events/${futureEventId}/interest`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(delRes.status).toBe(200);
    expect(delRes.body.removed).toBe(true);

    const myRes = await request(instance.app)
      .get('/api/interests/me')
      .set('Authorization', `Bearer ${userToken}`);
    expect(myRes.status).toBe(200);
    expect(myRes.body.interests).toHaveLength(0);
  });

  it('blocks ticket booking on coming_soon drops while allowing interest alerts until admin opens sales', async () => {
    const onSaleAt = new Date(Date.now() + 14 * 86400_000).toISOString();
    const createRes = await request(instance.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'DROP-2026-99',
        name: 'Solaris Future Arena Tour',
        venue: 'MetLife Stadium',
        category: 'concert',
        dateTime: new Date(Date.now() + 45 * 86400_000).toISOString(),
        ticketPrice: 95,
        seatsAvailable: 0,
        status: 'coming_soon',
        onSaleAt
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.event.status).toBe('coming_soon');
    expect(createRes.body.event.onSaleAt).toBe(onSaleAt);
    const dropId = createRes.body.event.id as string;

    // Booking must be rejected before tickets go on sale
    const blockedBook = await request(instance.app)
      .post(`/api/events/${dropId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 });
    expect(blockedBook.status).toBe(400);
    expect(blockedBook.body.error).toMatch(/not on sale yet/i);

    // User can still show interest & save a drop alert
    const interestRes = await request(instance.app)
      .post(`/api/events/${dropId}/interest`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ reminderOffset: '24h' });
    expect(interestRes.status).toBe(200);
    expect(interestRes.body.interest.event.status).toBe('coming_soon');

    // Admin later opens sales for the event
    const openSalesRes = await request(instance.app)
      .put(`/api/events/${dropId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'on_sale', seatsAvailable: 50 });
    expect(openSalesRes.status).toBe(200);
    expect(openSalesRes.body.event.status).toBe('on_sale');

    // Now user can book normally and sees updated status in /api/interests/me
    const bookRes = await request(instance.app)
      .post(`/api/events/${dropId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 2 });
    expect(bookRes.status).toBe(201);

    const listInterests = await request(instance.app)
      .get('/api/interests/me')
      .set('Authorization', `Bearer ${userToken}`);
    expect(listInterests.body.interests[0].event.status).toBe('on_sale');
  });
});
