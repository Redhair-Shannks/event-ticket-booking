import { describe, expect, it, vi } from 'vitest';
import { ApiClient, ApiError } from './client';
import { createApi, toSearchQuery } from './endpoints';
import { EMPTY_FILTERS } from './types';

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function clientWith(fetchFn: typeof fetch, token: string | null = null, onUnauthorized = vi.fn()) {
  return {
    client: new ApiClient({ baseUrl: '/api', getToken: () => token, onUnauthorized, fetchFn }),
    onUnauthorized,
  };
}

describe('ApiClient', () => {
  it('sends JSON with the bearer token and returns the parsed body', async () => {
    const fetchFn = vi.fn().mockResolvedValue(jsonResponse(201, { id: 1 }));
    const { client } = clientWith(fetchFn, 'abc123');

    const result = await client.post('/events/1/book', { tickets: 2 });

    expect(result).toEqual({ id: 1 });
    const [url, init] = fetchFn.mock.calls[0]!;
    expect(url).toBe('/api/events/1/book');
    expect(init.method).toBe('POST');
    expect(init.body).toBe(JSON.stringify({ tickets: 2 }));
    expect(init.headers).toMatchObject({
      'Content-Type': 'application/json',
      Authorization: 'Bearer abc123',
    });
  });

  it('sends no Authorization header when logged out', async () => {
    const fetchFn = vi.fn().mockResolvedValue(jsonResponse(200, []));
    const { client } = clientWith(fetchFn, null);

    await client.get('/events');

    expect(fetchFn.mock.calls[0]![1].headers).not.toHaveProperty('Authorization');
  });

  it('resolves to undefined for 204 No Content', async () => {
    const fetchFn = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    const { client } = clientWith(fetchFn, 't');

    await expect(client.delete('/events/1')).resolves.toBeUndefined();
  });

  it('throws an ApiError carrying the server’s message, code and field details', async () => {
    const fetchFn = vi.fn().mockResolvedValue(
      jsonResponse(400, {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Tickets must be a whole number of at least 1',
          details: [{ field: 'tickets', message: 'Tickets must be a whole number of at least 1' }],
        },
      }),
    );
    const { client } = clientWith(fetchFn, 't');

    const error = await client.post('/events/1/book', { tickets: 0 }).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 400,
      code: 'VALIDATION_ERROR',
      message: 'Tickets must be a whole number of at least 1',
      details: [{ field: 'tickets', message: 'Tickets must be a whole number of at least 1' }],
    });
  });

  it('falls back to a generic message when the error body is not JSON', async () => {
    const fetchFn = vi.fn().mockResolvedValue(new Response('<html>Bad gateway</html>', { status: 502 }));
    const { client } = clientWith(fetchFn, 't');

    await expect(client.get('/events')).rejects.toMatchObject({
      status: 502,
      message: 'The server returned an unexpected response (502)',
    });
  });

  it('turns a network failure into a friendly ApiError', async () => {
    const fetchFn = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    const { client } = clientWith(fetchFn, 't');

    await expect(client.get('/events')).rejects.toMatchObject({
      status: 0,
      message: 'Cannot reach the server. Check your connection and try again.',
    });
  });

  it('reports an expired session when a request with a token gets a 401', async () => {
    const fetchFn = vi.fn().mockResolvedValue(
      jsonResponse(401, { error: { code: 'UNAUTHORIZED', message: 'expired' } }),
    );
    const { client, onUnauthorized } = clientWith(fetchFn, 'old-token');

    await expect(client.get('/bookings/me')).rejects.toBeInstanceOf(ApiError);
    expect(onUnauthorized).toHaveBeenCalledOnce();
  });

  it('does not treat a failed login (no token) as an expired session', async () => {
    const fetchFn = vi.fn().mockResolvedValue(
      jsonResponse(401, { error: { code: 'UNAUTHORIZED', message: 'Invalid email or password' } }),
    );
    const { client, onUnauthorized } = clientWith(fetchFn, null);

    await expect(client.post('/auth/login', {})).rejects.toMatchObject({
      message: 'Invalid email or password',
    });
    expect(onUnauthorized).not.toHaveBeenCalled();
  });
});

describe('toSearchQuery', () => {
  it('includes only the filters that are filled in', () => {
    const query = toSearchQuery({ ...EMPTY_FILTERS, name: '  jazz ', category: 'concert' });

    expect(Object.fromEntries(new URLSearchParams(query))).toEqual({
      name: 'jazz',
      category: 'concert',
    });
  });

  it('turns calendar dates into whole-day ISO bounds and passes prices through', () => {
    const query = toSearchQuery({
      ...EMPTY_FILTERS,
      from: '2030-03-01',
      to: '2030-03-31',
      minPrice: '100',
      maxPrice: '2500',
    });

    expect(Object.fromEntries(new URLSearchParams(query))).toEqual({
      from: '2030-03-01T00:00:00.000Z',
      to: '2030-03-31T23:59:59.999Z',
      minPrice: '100',
      maxPrice: '2500',
    });
  });
});

describe('createApi', () => {
  it('maps each operation to the documented endpoint', async () => {
    const fetchFn = vi.fn().mockImplementation(() => Promise.resolve(jsonResponse(200, {})));
    const api = createApi(clientWith(fetchFn, 't').client);

    await api.register({ name: 'Asha', email: 'a@x.io', password: 'pw' });
    await api.login({ email: 'a@x.io', password: 'pw' });
    await api.me();
    await api.listEvents();
    await api.createEvent({ code: 'C1', name: 'N', venue: 'V', category: 'comedy', startsAt: 'S', price: 1, seatsAvailable: 2 });
    await api.updateEvent(5, { name: 'Renamed' });
    await api.deleteEvent(5);
    await api.searchEvents({ ...EMPTY_FILTERS, venue: 'arena' });
    await api.bookTickets(5, 3);
    await api.addSeats(5, 50);
    await api.myBookings();
    await api.cancelBooking(9);

    const calls = fetchFn.mock.calls.map(([url, init]) => `${init.method} ${url} ${init.body ?? ''}`.trim());
    expect(calls).toEqual([
      'POST /api/auth/register {"name":"Asha","email":"a@x.io","password":"pw"}',
      'POST /api/auth/login {"email":"a@x.io","password":"pw"}',
      'GET /api/auth/me',
      'GET /api/events',
      'POST /api/events {"code":"C1","name":"N","venue":"V","category":"comedy","startsAt":"S","price":1,"seatsAvailable":2}',
      'PUT /api/events/5 {"name":"Renamed"}',
      'DELETE /api/events/5',
      'GET /api/events/search?venue=arena',
      'POST /api/events/5/book {"tickets":3}',
      'POST /api/events/5/add-seats {"seats":50}',
      'GET /api/bookings/me',
      'POST /api/bookings/9/cancel',
    ]);
  });
});
