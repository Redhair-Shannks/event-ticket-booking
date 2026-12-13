import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { bearer, createEvent, signInAdmin, signUpUser, type Session } from './support/fixtures.js';
import { createTestContext, type TestContext } from './support/testContext.js';

/** A small catalogue spread across categories, dates and prices (TEST_NOW is 2030-01-15). */
const CATALOGUE = [
  { code: 'JAZZ', name: 'Jazz Evening', venue: 'Blue Note Club', category: 'concert', startsAt: '2030-02-10T20:00:00Z', price: 30 },
  { code: 'HAMLET', name: 'Hamlet', venue: 'Royal Theatre', category: 'theatre', startsAt: '2030-02-25T19:00:00Z', price: 55 },
  { code: 'TECH', name: 'TechConf 2030', venue: 'Convention Centre', category: 'conference', startsAt: '2030-03-05T09:00:00Z', price: 199 },
  { code: 'DERBY', name: 'City Derby', venue: 'National Stadium', category: 'sports', startsAt: '2030-04-20T15:00:00Z', price: 75 },
  { code: 'JAZZFEST', name: 'Summer Jazz Festival', venue: 'Riverside Park', category: 'festival', startsAt: '2030-07-01T12:00:00Z', price: 120 },
];

describe('GET /api/events/search', () => {
  let ctx: TestContext;
  let customer: Session;

  beforeEach(async () => {
    ctx = createTestContext();
    const admin = await signInAdmin(ctx);
    customer = await signUpUser(ctx);
    for (const event of CATALOGUE) {
      await createEvent(ctx, admin, event);
    }
  });

  const search = (query: Record<string, string | number>) =>
    request(ctx.app).get('/api/events/search').query(query).set(bearer(customer.token));

  const codesFor = async (query: Record<string, string | number>) => {
    const response = await search(query);
    expect(response.status).toBe(200);
    return response.body.map((event: { code: string }) => event.code);
  };

  it('returns every upcoming event, soonest first, when no filter is given', async () => {
    expect(await codesFor({})).toEqual(['JAZZ', 'HAMLET', 'TECH', 'DERBY', 'JAZZFEST']);
  });

  it('matches part of the name, ignoring case', async () => {
    expect(await codesFor({ name: 'jAzZ' })).toEqual(['JAZZ', 'JAZZFEST']);
  });

  it('matches part of the venue, ignoring case', async () => {
    expect(await codesFor({ venue: 'stadium' })).toEqual(['DERBY']);
  });

  it('filters by category', async () => {
    expect(await codesFor({ category: 'theatre' })).toEqual(['HAMLET']);
  });

  it('filters by a date range, with date-only bounds covering whole days', async () => {
    expect(await codesFor({ from: '2030-02-01', to: '2030-02-25' })).toEqual(['JAZZ', 'HAMLET']);
  });

  it('accepts full ISO date-times as bounds', async () => {
    expect(
      await codesFor({ from: '2030-02-10T20:00:00Z', to: '2030-02-25T18:59:59Z' }),
    ).toEqual(['JAZZ']);
  });

  it('filters by an inclusive price range', async () => {
    expect(await codesFor({ minPrice: 55, maxPrice: 120 })).toEqual(['HAMLET', 'DERBY', 'JAZZFEST']);
  });

  it('combines filters', async () => {
    expect(await codesFor({ name: 'jazz', maxPrice: 100 })).toEqual(['JAZZ']);
  });

  it('ignores empty filter values', async () => {
    expect(await codesFor({ name: '', category: '', minPrice: '' })).toHaveLength(5);
  });

  it('never returns events that have already started', async () => {
    ctx.clock.set(new Date('2030-02-20T00:00:00Z'));

    expect(await codesFor({ from: '2030-01-01' })).toEqual(['HAMLET', 'TECH', 'DERBY', 'JAZZFEST']);
  });

  it('treats SQL wildcards in the text literally', async () => {
    expect(await codesFor({ name: '%' })).toEqual([]);
    expect(await codesFor({ venue: '_' })).toEqual([]);
  });

  it.each([
    ['an unknown category', { category: 'opera' }, 'category'],
    ['a malformed date', { from: '15/01/2030' }, 'from'],
    ['a non-numeric price', { minPrice: 'cheap' }, 'minPrice'],
    ['a negative price', { maxPrice: -1 }, 'maxPrice'],
    ['a minimum price above the maximum', { minPrice: 100, maxPrice: 10 }, 'minPrice'],
    ['a start date after the end date', { from: '2030-05-01', to: '2030-04-01' }, 'from'],
  ])('rejects %s with a 400', async (_case, query, field) => {
    const response = await search(query);

    expect(response.status).toBe(400);
    expect(response.body.error.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ field })]),
    );
  });

  it('requires authentication', async () => {
    const response = await request(ctx.app).get('/api/events/search');

    expect(response.status).toBe(401);
  });
});
