import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp, type AppInstance } from '../src/app';
import { createTempDbPath } from './helpers/testDb';

describe('Interested Events & Reminders API', () => {
  let instance: AppInstance;
  let cleanup: () => void;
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
    const adminToken = adminLogin.body.token as string;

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
});
