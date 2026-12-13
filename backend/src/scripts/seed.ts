/**
 * Fills the database with an admin, a demo user, sample events and a few
 * bookings so the app has something to show. Safe to run repeatedly:
 * anything that already exists is left alone.
 *
 *   npm run seed
 */
import { loadConfig } from '../config.js';
import { buildServices, type Services } from '../container.js';
import { openDatabase } from '../db/database.js';
import { systemClock } from '../domain/clock.js';
import type { EventCategory, EventDetails } from '../domain/event.js';
import { toCents } from '../domain/money.js';
import type { Role } from '../domain/user.js';

const config = loadConfig();
const db = openDatabase(config.databaseFile);
const services = buildServices(db, config, systemClock);

const ADMIN = {
  name: 'Admin',
  email: process.env.ADMIN_EMAIL ?? 'admin@example.com',
  password: process.env.ADMIN_PASSWORD ?? 'Admin@12345',
};
const DEMO_USER = { name: 'Demo User', email: 'user@example.com', password: 'User@12345' };

/** A local date `days` from today at `hour:minute`. */
function daysFromNow(days: number, hour: number, minute = 0): Date {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, minute, 0, 0);
  return date;
}

const sample = (
  code: string,
  name: string,
  venue: string,
  category: EventCategory,
  startsAt: Date,
  price: number,
  seatsAvailable: number,
): EventDetails => ({ code, name, venue, category, startsAt, priceCents: toCents(price), seatsAvailable });

const SAMPLE_EVENTS: EventDetails[] = [
  sample('JAZZ-TERRACE', 'Jazz on the Terrace', 'Blue Lotus Lounge, Mumbai', 'concert', daysFromNow(2, 20), 1199, 60),
  sample('LAUGH-RIOT', 'Laugh Riot: Stand-up Special', 'Chuckle Box, Pune', 'comedy', daysFromNow(3, 21), 599, 0),
  sample('NEON-NIGHTS', 'Neon Nights Live', 'Skyline Arena, Mumbai', 'concert', daysFromNow(5, 19, 30), 1499, 250),
  sample('HAMLET-REIMAGINED', 'Hamlet Reimagined', 'The Grand Lyceum, Kolkata', 'theatre', daysFromNow(8, 18, 30), 799, 120),
  sample('CLOUD-SUMMIT', 'Cloud Native Summit', 'Tech Park Convention Hall, Bengaluru', 'conference', daysFromNow(12, 9, 30), 2999, 400),
  sample('GLASS-GARDEN', 'The Glass Garden', 'Little Stage Theatre, Chennai', 'theatre', daysFromNow(15, 19), 450, 90),
  sample('DERBY-FINAL', 'City Derby Final', 'National Stadium, Delhi', 'sports', daysFromNow(20, 17), 999, 1200),
  sample('AI-FORUM', 'Applied AI Forum', 'Hitech Convention Centre, Hyderabad', 'conference', daysFromNow(30, 10), 4500, 300),
  sample('MONSOON-FEST', 'Monsoon Music Festival', 'Riverside Grounds, Goa', 'festival', daysFromNow(45, 16), 3499, 5000),
  sample('SUNRISE-RUN', 'Sunrise Half Marathon', 'Marine Drive, Mumbai', 'sports', daysFromNow(60, 5, 30), 0, 2000),
];

async function ensureUser(
  svc: Services,
  account: { name: string; email: string; password: string },
  role: Role,
): Promise<number> {
  const existing = svc.users.findCredentialsByEmail(account.email);
  if (existing) {
    return existing.id;
  }
  const passwordHash = await svc.passwords.hash(account.password);
  const user = svc.users.create({ name: account.name, email: account.email, passwordHash, role });
  console.log(`  created ${role} ${account.email}`);
  return user.id;
}

function ensureEvents(svc: Services): Map<string, number> {
  const existing = new Map(svc.events.search({}).map((event) => [event.code, event.id]));
  for (const details of SAMPLE_EVENTS) {
    if (!existing.has(details.code)) {
      const event = svc.events.create(details);
      existing.set(event.code, event.id);
      console.log(`  created event ${event.code}`);
    }
  }
  return existing;
}

function ensureDemoBookings(svc: Services, userId: number, eventIds: Map<string, number>): void {
  if (svc.bookings.listForUser(userId).length > 0) {
    return;
  }
  const idOf = (code: string) => eventIds.get(code)!;
  svc.bookings.book(userId, idOf('DERBY-FINAL'), 1);
  const cancelled = svc.bookings.book(userId, idOf('GLASS-GARDEN'), 2);
  svc.bookings.cancel(userId, cancelled.id);
  svc.bookings.book(userId, idOf('MONSOON-FEST'), 3);
  svc.bookings.book(userId, idOf('JAZZ-TERRACE'), 2);
  console.log('  created demo bookings');
}

async function seed(): Promise<void> {
  console.log(`Seeding ${config.databaseFile}`);
  await ensureUser(services, ADMIN, 'admin');
  const demoUserId = await ensureUser(services, DEMO_USER, 'user');
  const eventIds = ensureEvents(services);
  ensureDemoBookings(services, demoUserId, eventIds);
  console.log('Done.');
  console.log(`  Admin login: ${ADMIN.email}`);
  console.log(`  User login:  ${DEMO_USER.email}`);
}

seed()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.close());
