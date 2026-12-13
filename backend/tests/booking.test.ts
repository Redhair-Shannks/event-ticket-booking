import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  book,
  createEvent,
  seatsLeft,
  signInAdmin,
  signUpUser,
  type Session,
} from './support/fixtures.js';
import { createTestContext, TEST_NOW, type TestContext } from './support/testContext.js';

describe('POST /api/events/:id/book', () => {
  let ctx: TestContext;
  let admin: Session;
  let customer: Session;

  beforeEach(async () => {
    ctx = createTestContext();
    admin = await signInAdmin(ctx);
    customer = await signUpUser(ctx);
  });

  it('confirms the booking and records who, what, how many, the total and when', async () => {
    const event = await createEvent(ctx, admin, { price: 49.99, seatsAvailable: 10 });

    const response = await book(ctx, customer, event.id, { tickets: 2 });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      id: expect.any(Number),
      userId: customer.user.id,
      eventId: event.id,
      tickets: 2,
      unitPrice: 49.99,
      totalPrice: 99.98,
      status: 'confirmed',
      bookedAt: TEST_NOW.toISOString(),
      cancelledAt: null,
      event: {
        id: event.id,
        code: 'ROCK-2030',
        name: 'Rock Night',
        venue: 'Arena Hall',
        category: 'concert',
        startsAt: '2030-03-01T19:30:00.000Z',
      },
    });
  });

  it('reduces the seats available by the number of tickets', async () => {
    const event = await createEvent(ctx, admin, { seatsAvailable: 10 });

    await book(ctx, customer, event.id, { tickets: 3 });

    expect(await seatsLeft(ctx, customer, event.id)).toBe(7);
  });

  it('computes the total in exact cents', async () => {
    const event = await createEvent(ctx, admin, { price: 0.1, seatsAvailable: 10 });

    const response = await book(ctx, customer, event.id, { tickets: 3 });

    expect(response.body.totalPrice).toBe(0.3);
  });

  it('allows booking every remaining seat', async () => {
    const event = await createEvent(ctx, admin, { seatsAvailable: 4 });

    const response = await book(ctx, customer, event.id, { tickets: 4 });

    expect(response.status).toBe(201);
    expect(await seatsLeft(ctx, customer, event.id)).toBe(0);
  });

  it.each([
    ['zero tickets', { tickets: 0 }],
    ['negative tickets', { tickets: -2 }],
    ['fractional tickets', { tickets: 1.5 }],
    ['tickets as text', { tickets: '2' }],
    ['null tickets', { tickets: null }],
    ['no ticket count', {}],
  ])('rejects %s with a 400 and leaves the seats alone', async (_case, body) => {
    const event = await createEvent(ctx, admin, { seatsAvailable: 10 });

    const response = await book(ctx, customer, event.id, body);

    expect(response.status).toBe(400);
    expect(response.body.error.message).toBe('Tickets must be a whole number of at least 1');
    expect(await seatsLeft(ctx, customer, event.id)).toBe(10);
  });

  it('rejects more tickets than seats available and leaves the seats alone', async () => {
    const event = await createEvent(ctx, admin, { seatsAvailable: 3 });

    const response = await book(ctx, customer, event.id, { tickets: 4 });

    expect(response.status).toBe(409);
    expect(response.body.error.message).toBe('Only 3 seats are available for this event');
    expect(await seatsLeft(ctx, customer, event.id)).toBe(3);
  });

  it('says plainly when an event is sold out', async () => {
    const event = await createEvent(ctx, admin, { seatsAvailable: 0 });

    const response = await book(ctx, customer, event.id, { tickets: 1 });

    expect(response.status).toBe(409);
    expect(response.body.error.message).toBe('This event is sold out');
  });

  it('refuses to book an event that has already started', async () => {
    const event = await createEvent(ctx, admin, {
      startsAt: '2030-02-01T18:00:00Z',
      seatsAvailable: 10,
    });
    ctx.clock.set(new Date('2030-02-01T18:00:00Z'));

    const response = await book(ctx, customer, event.id, { tickets: 1 });

    expect(response.status).toBe(409);
    expect(response.body.error.message).toBe('This event has already started and can no longer be booked');
    expect(await seatsLeft(ctx, customer, event.id)).toBe(10);
  });

  it('never oversells when requests race for the last seats', async () => {
    const event = await createEvent(ctx, admin, { seatsAvailable: 5 });
    const other = await signUpUser(ctx);

    const responses = await Promise.all([
      book(ctx, customer, event.id, { tickets: 3 }),
      book(ctx, other, event.id, { tickets: 3 }),
    ]);

    expect(responses.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(await seatsLeft(ctx, customer, event.id)).toBe(2);
  });

  it('answers 404 for an unknown event', async () => {
    const response = await book(ctx, customer, 999, { tickets: 1 });

    expect(response.status).toBe(404);
  });

  it('requires authentication', async () => {
    const event = await createEvent(ctx, admin);

    const response = await request(ctx.app).post(`/api/events/${event.id}/book`).send({ tickets: 1 });

    expect(response.status).toBe(401);
  });
});
