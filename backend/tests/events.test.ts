import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  bearer,
  createEvent,
  eventPayload,
  signInAdmin,
  signUpUser,
  type Session,
} from './support/fixtures.js';
import { createTestContext, type TestContext } from './support/testContext.js';

describe('Events API', () => {
  let ctx: TestContext;
  let admin: Session;
  let customer: Session;

  beforeEach(async () => {
    ctx = createTestContext();
    admin = await signInAdmin(ctx);
    customer = await signUpUser(ctx);
  });

  describe('POST /api/events', () => {
    const post = (session: Session | undefined, body: object) => {
      const req = request(ctx.app).post('/api/events');
      return (session ? req.set(bearer(session.token)) : req).send(body);
    };

    it('lets an admin create an event with all its details', async () => {
      const response = await post(admin, eventPayload());

      expect(response.status).toBe(201);
      expect(response.body).toEqual({
        id: expect.any(Number),
        code: 'ROCK-2030',
        name: 'Rock Night',
        venue: 'Arena Hall',
        category: 'concert',
        startsAt: '2030-03-01T19:30:00.000Z',
        price: 49.99,
        seatsAvailable: 100,
      });
    });

    it('stores the event code in upper case without surrounding spaces', async () => {
      const response = await post(admin, eventPayload({ code: '  rock-2030 ' }));

      expect(response.body.code).toBe('ROCK-2030');
    });

    it('converts a start time with a UTC offset to UTC', async () => {
      const response = await post(admin, eventPayload({ startsAt: '2030-03-01T21:00:00+05:30' }));

      expect(response.body.startsAt).toBe('2030-03-01T15:30:00.000Z');
    });

    it('allows free events and events with no seats yet', async () => {
      const response = await post(admin, eventPayload({ price: 0, seatsAvailable: 0 }));

      expect(response.status).toBe(201);
    });

    it('requires authentication', async () => {
      const response = await post(undefined, eventPayload());

      expect(response.status).toBe(401);
    });

    it('is forbidden for non-admin users', async () => {
      const response = await post(customer, eventPayload());

      expect(response.status).toBe(403);
    });

    it('rejects a code that is already used, ignoring letter case', async () => {
      await post(admin, eventPayload({ code: 'ROCK-2030' }));

      const response = await post(admin, eventPayload({ code: 'rock-2030', name: 'Other' }));

      expect(response.status).toBe(409);
      expect(response.body.error.message).toBe('An event with code ROCK-2030 already exists');
    });

    it('rejects an event that would start in the past', async () => {
      const response = await post(admin, eventPayload({ startsAt: '2030-01-14T10:00:00Z' }));

      expect(response.status).toBe(400);
      expect(response.body.error.message).toBe('Event date and time must be in the future');
    });

    it.each([
      ['missing code', { code: undefined }, 'code'],
      ['code with spaces inside', { code: 'ROCK 2030' }, 'code'],
      ['missing name', { name: undefined }, 'name'],
      ['blank venue', { venue: '  ' }, 'venue'],
      ['unknown category', { category: 'opera-ish' }, 'category'],
      ['date without a time zone', { startsAt: '2030-03-01T19:30' }, 'startsAt'],
      ['unparseable date', { startsAt: 'next friday' }, 'startsAt'],
      ['negative price', { price: -1 }, 'price'],
      ['price with fractions of a cent', { price: 10.005 }, 'price'],
      ['price as text', { price: '10' }, 'price'],
      ['negative seats', { seatsAvailable: -5 }, 'seatsAvailable'],
      ['fractional seats', { seatsAvailable: 2.5 }, 'seatsAvailable'],
    ])('rejects %s with a 400 naming the field', async (_case, overrides, field) => {
      const response = await post(admin, eventPayload(overrides));

      expect(response.status).toBe(400);
      expect(response.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field })]),
      );
    });
  });

  describe('GET /api/events', () => {
    const list = (session?: Session) => {
      const req = request(ctx.app).get('/api/events');
      return session ? req.set(bearer(session.token)) : req;
    };

    it('requires authentication', async () => {
      const response = await list();

      expect(response.status).toBe(401);
    });

    it('lists upcoming events, soonest first', async () => {
      await createEvent(ctx, admin, { code: 'LATER', startsAt: '2030-06-01T18:00:00Z' });
      await createEvent(ctx, admin, { code: 'SOONER', startsAt: '2030-02-01T18:00:00Z' });

      const response = await list(customer);

      expect(response.status).toBe(200);
      expect(response.body.map((event: { code: string }) => event.code)).toEqual(['SOONER', 'LATER']);
    });

    it('leaves out events that have already started', async () => {
      await createEvent(ctx, admin, { code: 'EARLY', startsAt: '2030-02-01T18:00:00Z' });
      await createEvent(ctx, admin, { code: 'LATE', startsAt: '2030-06-01T18:00:00Z' });
      ctx.clock.set(new Date('2030-03-01T00:00:00Z'));

      const response = await list(customer);

      expect(response.body.map((event: { code: string }) => event.code)).toEqual(['LATE']);
    });

    it('returns an empty list when nothing is scheduled', async () => {
      const response = await list(customer);

      expect(response.body).toEqual([]);
    });
  });

  describe('GET /api/events/:id', () => {
    it('returns a single event', async () => {
      const event = await createEvent(ctx, admin);

      const response = await request(ctx.app)
        .get(`/api/events/${event.id}`)
        .set(bearer(customer.token));

      expect(response.status).toBe(200);
      expect(response.body).toEqual(event);
    });

    it('answers 404 for an unknown event', async () => {
      const response = await request(ctx.app).get('/api/events/999').set(bearer(customer.token));

      expect(response.status).toBe(404);
      expect(response.body.error.message).toBe('Event 999 not found');
    });

    it.each(['abc', '0', '-3', '1.5'])('rejects the malformed id %s with a 400', async (id) => {
      const response = await request(ctx.app).get(`/api/events/${id}`).set(bearer(customer.token));

      expect(response.status).toBe(400);
    });
  });

  describe('PUT /api/events/:id', () => {
    const put = (session: Session, id: number, body: object) =>
      request(ctx.app).put(`/api/events/${id}`).set(bearer(session.token)).send(body);

    it('lets an admin change some of the details, keeping the rest', async () => {
      const event = await createEvent(ctx, admin);

      const response = await put(admin, event.id, { name: 'Rock Night II', price: 59.5 });

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ ...event, name: 'Rock Night II', price: 59.5 });
    });

    it('persists the change', async () => {
      const event = await createEvent(ctx, admin);
      await put(admin, event.id, { venue: 'Open Air Stage', seatsAvailable: 250 });

      const response = await request(ctx.app)
        .get(`/api/events/${event.id}`)
        .set(bearer(customer.token));

      expect(response.body).toMatchObject({ venue: 'Open Air Stage', seatsAvailable: 250 });
    });

    it('allows an event to keep its own code', async () => {
      const event = await createEvent(ctx, admin, { code: 'KEEP-ME' });

      const response = await put(admin, event.id, { code: 'keep-me', name: 'Renamed' });

      expect(response.status).toBe(200);
      expect(response.body.code).toBe('KEEP-ME');
    });

    it('rejects taking another event’s code', async () => {
      await createEvent(ctx, admin, { code: 'TAKEN' });
      const event = await createEvent(ctx, admin, { code: 'MINE' });

      const response = await put(admin, event.id, { code: 'taken' });

      expect(response.status).toBe(409);
      expect(response.body.error.message).toBe('An event with code TAKEN already exists');
    });

    it('rejects moving the event into the past', async () => {
      const event = await createEvent(ctx, admin);

      const response = await put(admin, event.id, { startsAt: '2029-12-31T20:00:00Z' });

      expect(response.status).toBe(400);
    });

    it('rejects an empty update', async () => {
      const event = await createEvent(ctx, admin);

      const response = await put(admin, event.id, {});

      expect(response.status).toBe(400);
      expect(response.body.error.message).toBe('Provide at least one field to update');
    });

    it('validates the fields it is given', async () => {
      const event = await createEvent(ctx, admin);

      const response = await put(admin, event.id, { price: -10 });

      expect(response.status).toBe(400);
      expect(response.body.error.details[0].field).toBe('price');
    });

    it('answers 404 for an unknown event', async () => {
      const response = await put(admin, 999, { name: 'Ghost' });

      expect(response.status).toBe(404);
    });

    it('is forbidden for non-admin users', async () => {
      const event = await createEvent(ctx, admin);

      const response = await put(customer, event.id, { name: 'Hacked' });

      expect(response.status).toBe(403);
    });
  });

  describe('DELETE /api/events/:id', () => {
    const remove = (session: Session, id: number) =>
      request(ctx.app).delete(`/api/events/${id}`).set(bearer(session.token));

    it('lets an admin delete an event', async () => {
      const event = await createEvent(ctx, admin);

      const response = await remove(admin, event.id);

      expect(response.status).toBe(204);
      const after = await request(ctx.app).get(`/api/events/${event.id}`).set(bearer(admin.token));
      expect(after.status).toBe(404);
    });

    it('answers 404 for an unknown event', async () => {
      const response = await remove(admin, 999);

      expect(response.status).toBe(404);
    });

    it('is forbidden for non-admin users', async () => {
      const event = await createEvent(ctx, admin);

      const response = await remove(customer, event.id);

      expect(response.status).toBe(403);
    });
  });
});
