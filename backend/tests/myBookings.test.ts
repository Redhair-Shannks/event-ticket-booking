import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  bearer,
  book,
  createEvent,
  signInAdmin,
  signUpUser,
  type Session,
} from './support/fixtures.js';
import { createTestContext, type TestContext } from './support/testContext.js';

describe('GET /api/bookings/me', () => {
  let ctx: TestContext;
  let admin: Session;
  let customer: Session;

  beforeEach(async () => {
    ctx = createTestContext();
    admin = await signInAdmin(ctx);
    customer = await signUpUser(ctx);
  });

  const myBookings = (session: Session) =>
    request(ctx.app).get('/api/bookings/me').set(bearer(session.token));

  it('lists the current user’s bookings, newest first, with their events', async () => {
    const rock = await createEvent(ctx, admin, { code: 'ROCK' });
    const jazz = await createEvent(ctx, admin, { code: 'JAZZ', name: 'Jazz Night' });
    await book(ctx, customer, rock.id, { tickets: 1 });
    ctx.clock.set(new Date('2030-01-16T09:00:00Z'));
    await book(ctx, customer, jazz.id, { tickets: 2 });

    const response = await myBookings(customer);

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(2);
    expect(response.body[0]).toMatchObject({
      tickets: 2,
      status: 'confirmed',
      bookedAt: '2030-01-16T09:00:00.000Z',
      event: { code: 'JAZZ', name: 'Jazz Night' },
    });
    expect(response.body[1].event.code).toBe('ROCK');
  });

  it('does not show other people’s bookings', async () => {
    const event = await createEvent(ctx, admin);
    const someoneElse = await signUpUser(ctx);
    await book(ctx, someoneElse, event.id, { tickets: 1 });

    const response = await myBookings(customer);

    expect(response.body).toEqual([]);
  });

  it('keeps the price paid even if the event price changes later', async () => {
    const event = await createEvent(ctx, admin, { price: 20 });
    await book(ctx, customer, event.id, { tickets: 3 });
    await request(ctx.app).put(`/api/events/${event.id}`).set(bearer(admin.token)).send({ price: 35 });

    const response = await myBookings(customer);

    expect(response.body[0]).toMatchObject({ unitPrice: 20, totalPrice: 60 });
  });

  it('drops bookings whose event has been deleted', async () => {
    const event = await createEvent(ctx, admin);
    await book(ctx, customer, event.id, { tickets: 1 });
    await request(ctx.app).delete(`/api/events/${event.id}`).set(bearer(admin.token));

    const response = await myBookings(customer);

    expect(response.body).toEqual([]);
  });

  it('requires authentication', async () => {
    const response = await request(ctx.app).get('/api/bookings/me');

    expect(response.status).toBe(401);
  });
});
