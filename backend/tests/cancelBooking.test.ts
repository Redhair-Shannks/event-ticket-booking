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
import { createTestContext, TEST_NOW, type TestContext } from './support/testContext.js';

describe('POST /api/bookings/:id/cancel', () => {
  let ctx: TestContext;
  let admin: Session;
  let customer: Session;
  let eventId: number;
  let bookingId: number;

  beforeEach(async () => {
    ctx = createTestContext();
    admin = await signInAdmin(ctx);
    customer = await signUpUser(ctx);
    const event = await createEvent(ctx, admin, {
      startsAt: '2030-02-01T18:00:00Z',
      seatsAvailable: 10,
    });
    eventId = event.id;
    bookingId = (await book(ctx, customer, eventId, { tickets: 4 })).body.id;
  });

  const cancel = (session: Session, id: number | string = bookingId) =>
    request(ctx.app).post(`/api/bookings/${id}/cancel`).set(bearer(session.token));

  it('marks the booking cancelled and records when', async () => {
    const response = await cancel(customer);

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      id: bookingId,
      status: 'cancelled',
      cancelledAt: TEST_NOW.toISOString(),
    });
  });

  it('returns the tickets to the seats available', async () => {
    expect(await seatsLeft(ctx, customer, eventId)).toBe(6);

    await cancel(customer);

    expect(await seatsLeft(ctx, customer, eventId)).toBe(10);
  });

  it('shows up as cancelled in the user’s bookings', async () => {
    await cancel(customer);

    const response = await request(ctx.app).get('/api/bookings/me').set(bearer(customer.token));

    expect(response.body[0].status).toBe('cancelled');
  });

  it('only lets the person who booked cancel it', async () => {
    const stranger = await signUpUser(ctx);

    const response = await cancel(stranger);

    expect(response.status).toBe(403);
    expect(response.body.error.message).toBe('You can only cancel your own bookings');
    expect(await seatsLeft(ctx, customer, eventId)).toBe(6);
  });

  it('does not let an admin cancel someone else’s booking either', async () => {
    const response = await cancel(admin);

    expect(response.status).toBe(403);
  });

  it('cannot cancel the same booking twice', async () => {
    await cancel(customer);

    const response = await cancel(customer);

    expect(response.status).toBe(409);
    expect(response.body.error.message).toBe('This booking is already cancelled');
    expect(await seatsLeft(ctx, customer, eventId)).toBe(10);
  });

  it('cannot cancel once the event has started', async () => {
    ctx.clock.set(new Date('2030-02-01T18:00:00Z'));

    const response = await cancel(customer);

    expect(response.status).toBe(409);
    expect(response.body.error.message).toBe(
      'This booking can no longer be cancelled because the event has started',
    );
    expect(await seatsLeft(ctx, customer, eventId)).toBe(6);
  });

  it('answers 404 for an unknown booking', async () => {
    const response = await cancel(customer, 999);

    expect(response.status).toBe(404);
    expect(response.body.error.message).toBe('Booking 999 not found');
  });

  it('rejects a malformed booking id', async () => {
    const response = await cancel(customer, 'abc');

    expect(response.status).toBe(400);
  });

  it('requires authentication', async () => {
    const response = await request(ctx.app).post(`/api/bookings/${bookingId}/cancel`);

    expect(response.status).toBe(401);
  });
});
