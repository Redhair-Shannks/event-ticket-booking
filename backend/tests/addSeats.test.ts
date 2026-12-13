import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  bearer,
  book,
  createEvent,
  seatsLeft,
  signInAdmin,
  signUpUser,
  type Session,
} from './support/fixtures.js';
import { createTestContext, type TestContext } from './support/testContext.js';

describe('POST /api/events/:id/add-seats', () => {
  let ctx: TestContext;
  let admin: Session;
  let customer: Session;

  beforeEach(async () => {
    ctx = createTestContext();
    admin = await signInAdmin(ctx);
    customer = await signUpUser(ctx);
  });

  const addSeats = (session: Session, eventId: number, body: object) =>
    request(ctx.app).post(`/api/events/${eventId}/add-seats`).set(bearer(session.token)).send(body);

  it('increases the seats available and returns the updated event', async () => {
    const event = await createEvent(ctx, admin, { seatsAvailable: 10 });

    const response = await addSeats(admin, event.id, { seats: 50 });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ ...event, seatsAvailable: 60 });
  });

  it('makes a sold-out event bookable again', async () => {
    const event = await createEvent(ctx, admin, { seatsAvailable: 0 });

    await addSeats(admin, event.id, { seats: 2 });
    const booking = await book(ctx, customer, event.id, { tickets: 2 });

    expect(booking.status).toBe(201);
  });

  it.each([
    ['zero seats', { seats: 0 }],
    ['negative seats', { seats: -5 }],
    ['fractional seats', { seats: 2.5 }],
    ['seats as text', { seats: 'ten' }],
    ['no seat count', {}],
  ])('rejects %s with a 400 and leaves the seats alone', async (_case, body) => {
    const event = await createEvent(ctx, admin, { seatsAvailable: 10 });

    const response = await addSeats(admin, event.id, body);

    expect(response.status).toBe(400);
    expect(response.body.error.message).toBe('Seats must be a whole number of at least 1');
    expect(await seatsLeft(ctx, admin, event.id)).toBe(10);
  });

  it('answers 404 for an unknown event', async () => {
    const response = await addSeats(admin, 999, { seats: 5 });

    expect(response.status).toBe(404);
  });

  it('is forbidden for non-admin users', async () => {
    const event = await createEvent(ctx, admin, { seatsAvailable: 10 });

    const response = await addSeats(customer, event.id, { seats: 5 });

    expect(response.status).toBe(403);
    expect(await seatsLeft(ctx, admin, event.id)).toBe(10);
  });
});
