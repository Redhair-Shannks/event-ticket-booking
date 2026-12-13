# Encore · Event Ticket Booking System

A full-stack event ticket booking system, built test-first as a TDD kata. Customers register, browse and search upcoming events, book tickets and cancel bookings. Admins publish, edit and delete events and release extra seats.

![Events dashboard](docs/screenshots/03-events.png)

- **Backend:** REST API in Node.js, TypeScript and Express 5. Data is stored in SQLite in a file on disk, and logins use JWTs.
- **Frontend:** React 19 single-page app with Tailwind CSS v4. It is responsive and has a dark "stage light" theme.
- **Tests:** 253 automated tests (Vitest, Supertest, Testing Library), plus a browser smoke test. Backend coverage is 99% of statements; frontend coverage is 94% (see the [test report](TEST_REPORT.md)).
- **Process:** red → green → refactor, visible in the commit history.

---

## Contents

1. [Features](#features)
2. [Tech stack](#tech-stack)
3. [Getting started](#getting-started)
4. [Running the tests](#running-the-tests)
5. [API reference](#api-reference)
6. [Business rules and design decisions](#business-rules-and-design-decisions)
7. [Architecture](#architecture)
8. [How it was built: TDD](#how-it-was-built-tdd)
9. [Screenshots](#screenshots)
10. [Test report](#test-report)
11. [My AI Usage](#my-ai-usage)
12. [Known limitations](#known-limitations)

---

## Features

**Customers**
- Register and log in. The session is stored as a JWT and is restored when the page reloads. An expired session sends you back to log in, with a notice.
- Browse upcoming events.
- Search and filter:
  - instant search by name
  - one-click category chips
  - a filter panel for venue, date range and price range
  - a message when filters contradict each other (for example, min price above max price)
- Book tickets with a ticket counter that shows the total as you go. The **Book** button is disabled with the reason when an event is sold out or has started.
- **My bookings** page:
  - totals for upcoming bookings, tickets held and amount spent
  - upcoming bookings listed separately from past and cancelled ones
  - **Cancel** shown only on bookings that can still be cancelled, with a confirmation step

**Admins**
- A **Manage events** table showing code, category, venue, start time, price and seats, with summary totals.
- Create and edit events. The form checks input before sending it, and any error from the server (such as a duplicate code) appears next to the field it concerns.
- Add seats to an event, and delete an event after a confirmation that warns its bookings go with it.

**Everyone**
- Responsive from phones (checked at 390 px wide) to wide desktops, with a mobile menu.
- Accessible: labelled controls, dialogs that work with the keyboard, and error messages announced to screen readers.

## Tech stack

| | |
| --- | --- |
| Backend | Node.js ≥ 22.13, TypeScript, Express 5, Zod 4 (validation), `node:sqlite` (Node's built-in SQLite, no native build step), jsonwebtoken, bcryptjs |
| Frontend | React 19, React Router, Vite, Tailwind CSS v4, lucide-react icons, self-hosted Inter and Space Grotesk fonts |
| Tests | Vitest + coverage-v8, Supertest, Testing Library (React, user-event, jest-dom), jsdom, playwright-core (browser smoke test) |

## Getting started

### Prerequisites

- **Node.js 22.13 or newer.** The backend uses Node's built-in `node:sqlite` module. Development used Node 26.
- npm (comes with Node).

### 1. Backend (API on http://localhost:4000)

```bash
cd backend
npm install
cp .env.example .env      # Windows PowerShell: Copy-Item .env.example .env
npm run seed              # creates ./data/app.db with demo users, events and bookings
npm run dev               # starts the API with auto-reload
```

Settings live in `backend/.env`; every one has a development default:

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `4000` | API port |
| `DATABASE_FILE` | `./data/app.db` | SQLite file (created on first run) |
| `JWT_SECRET` | a development secret | **Must** be set when `NODE_ENV=production`; the server refuses to start otherwise |
| `JWT_EXPIRES_IN` | `1d` | Token lifetime |
| `CORS_ORIGIN` | `http://localhost:5173` | Allowed browser origin |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | `admin@example.com` / `Admin@12345` | Admin account created by `npm run seed` |

Production build: `npm run build`, then `npm start`.

### 2. Frontend (http://localhost:5173)

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. The Vite dev server forwards `/api` to the backend on port 4000. To call an API somewhere else, set `VITE_API_URL` (for example `VITE_API_URL=https://api.example.com/api`).

Production build: `npm run build`, then `npm run preview`.

### Demo accounts (after `npm run seed`)

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@example.com` | `Admin@12345` |
| Customer | `user@example.com` | `User@12345` |

The seed creates 10 events. Their dates are set relative to the day you run it, so there is always something upcoming. They span all six categories, and include one sold-out event and one free event. The demo customer also gets a few bookings, one of them cancelled. Running the seed again changes nothing: it is idempotent.

You can also register a new account. New accounts are always customers; admins come from the seed or config.

## Running the tests

```bash
cd backend  && npm test               # 150 tests
cd frontend && npm test               # 103 tests
npm run test:coverage                 # in either package, with a coverage table
npm run typecheck                     # in either package
node scripts/test-report.mjs          # from the repo root: rebuilds TEST_REPORT.md
```

**End-to-end smoke test.** This drives a real browser (your installed Chrome, or Edge with `E2E_BROWSER=msedge`) against the running app. Start both servers on a freshly seeded database, then:

```bash
cd e2e
npm install
npm run smoke          # register → book → cancel → admin create / add seats / edit / delete
npm run screenshots    # regenerates docs/screenshots
```

## API reference

All endpoints are under `/api` and use JSON. Every endpoint except register, login and health needs an `Authorization: Bearer <token>` header.

| Method | Path | Who | Success | Notes |
| --- | --- | --- | --- | --- |
| `GET` | `/health` | anyone | 200 | Liveness check |
| `POST` | `/auth/register` | anyone | 201 `{ token, user }` | `{ name, email, password }`; password at least 8 characters; email is unique, ignoring case |
| `POST` | `/auth/login` | anyone | 200 `{ token, user }` | Wrong email and wrong password give the same 401 message |
| `GET` | `/auth/me` | user | 200 `{ user }` | Used to restore a session |
| `GET` | `/events` | user | 200 `Event[]` | Upcoming events only, soonest first |
| `GET` | `/events/search` | user | 200 `Event[]` | Query: `name`, `venue` (partial, ignores case), `category`, `from`, `to` (date or ISO date-time), `minPrice`, `maxPrice` |
| `GET` | `/events/:id` | user | 200 `Event` | |
| `POST` | `/events` | admin | 201 `Event` | `{ code, name, venue, category, startsAt, price, seatsAvailable }` |
| `PUT` | `/events/:id` | admin | 200 `Event` | Any non-empty subset of the fields above |
| `DELETE` | `/events/:id` | admin | 204 | Also deletes the event's bookings |
| `POST` | `/events/:id/add-seats` | admin | 200 `Event` | `{ seats }`, a whole number ≥ 1 |
| `POST` | `/events/:id/book` | user | 201 `Booking` | `{ tickets }`, a whole number from 1 up to the seats available |
| `GET` | `/bookings/me` | user | 200 `Booking[]` | The caller's bookings, newest first, including cancelled ones |
| `POST` | `/bookings/:id/cancel` | owner | 200 `Booking` | Gives the seats back to the event |

**Event:** `{ id, code, name, venue, category, startsAt, price, seatsAvailable }`
- `category` is one of `concert`, `conference`, `sports`, `theatre`, `comedy`, `festival`.
- `startsAt` is ISO 8601 with a time zone.
- `price` is in rupees, with up to 2 decimal places.

**Booking:** `{ id, userId, eventId, tickets, unitPrice, totalPrice, status, bookedAt, cancelledAt, event: { id, code, name, venue, category, startsAt } }`
- `status` is `confirmed` or `cancelled`.

**Errors** always look like `{ "error": { "code", "message", "details"? } }`. `details` lists the problems per field.

| Status | Code | When |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | Malformed body, query or id; for example `tickets: 0`, `tickets: 1.5`, a negative price, or a start date in the past |
| 401 | `UNAUTHORIZED` | Missing, invalid or expired token; bad login |
| 403 | `FORBIDDEN` | A non-admin calling an admin route; cancelling someone else's booking |
| 404 | `NOT_FOUND` | Unknown event, booking or route |
| 409 | `CONFLICT` | The request is valid but the current state won't allow it: duplicate email or event code, not enough seats, the event has started, the booking is already cancelled |

## Business rules and design decisions

**Rules from the brief**
- Event codes are unique on both create and update; an event may keep its own code. Codes are trimmed and stored in upper case, so `jazz-01` and `JAZZ-01` count as the same code. A unique, case-insensitive database index backs this up.
- Tickets must be a whole number ≥ 1 and no more than the seats available.
- A rejected booking changes nothing.
- Booking is atomic. A transaction (`BEGIN IMMEDIATE`) wraps a guarded `UPDATE … SET seats = seats - n WHERE seats >= n`, so two people racing for the last seats cannot oversell.
- An event that has started cannot be booked, and "started" includes the exact start time.
- A booking stores the unit price at booking time and `total = unit price × tickets`. Changing an event's price later does not change existing bookings, and a database `CHECK` constraint enforces the total.
- Only the owner can cancel, only before the event starts, and only once.
- Cancelling and returning the seats happen in one transaction. The status change is guarded (`WHERE status = 'confirmed'`), so two cancel requests at once can't return the seats twice.

**Decisions where the brief leaves room**
- **409 vs 400.** 400 means the request itself is malformed. 409 means it is well-formed but conflicts with current state (sold out, already cancelled, event started, duplicate code).
- **Upcoming only.** "Upcoming" means the start time is after now. Search also never returns started events, even when the date range would include them.
- **Starts in the future.** New events, and edits that change the date, must start in the future.
- **Delete cascades.** Deleting an event deletes its bookings. The admin UI warns about this before confirming.
- **Money.** Prices are stored as whole numbers of paise (1/100 of a rupee) to avoid floating-point rounding. The API uses decimal rupees and the UI shows Indian rupees (₹). A price of 0 shows as "Free".
- **Time zones.** Times are stored in UTC and shown in the viewer's own time zone. The admin form uses the browser's local time.
- **Fresh role checks.** Each request loads the user from the database, so a deleted user's token stops working at once, and the role always comes from the database rather than the token.
- **Seat edits.** The admin edit form only sends `seatsAvailable` if the admin actually changed it. Otherwise saving an edited name from a form left open for a while could undo bookings made in the meantime. **Add seats** increments the count on the server, so it is always safe.

## Architecture

```
backend/src
├── domain/        Entities, ports (interfaces), domain errors, money, clock: no Express, no SQL
├── services/      Business rules: AuthService, EventService, BookingService
├── repositories/  SQLite implementations of the repository ports
├── security/      bcrypt password hashing, JWT token service
├── db/            Connection, schema, transaction runner
├── http/          Routes, Zod request schemas, presenters, auth middleware, error handler
├── container.ts   Composition root: builds and wires everything
├── app.ts         Express app factory (used by tests and the server)
└── server.ts      Starts the HTTP server, with graceful shutdown
```

- **Dependency direction:** `http → services → domain ← repositories`.
- **Services depend on ports only.** They use interfaces for repositories, password hashing, tokens, transactions and the clock, so tests can swap in a fixed clock and an in-memory database.
- **Errors map to HTTP in one place.** Domain errors (`ValidationError`, `ConflictError`, …) don't know about HTTP; a single error handler turns them into status codes.
- **The database protects itself too.** Business rules are checked in services, and SQLite `CHECK`, `UNIQUE` and foreign-key constraints also apply, so bad data can't get in even if a service has a bug.

```
frontend/src
├── api/         Typed fetch client (ApiError, 401 handling), endpoint map, wire types
├── auth/        AuthContext (login, register, restore, expiry), route guards, token storage
├── pages/       Events, My bookings, Admin, Login, Register, Not found
├── components/  EventCard, BookingDialog, EventFilters, BookingCard, admin dialogs, ui/ (Button, Modal, …)
├── lib/         Pure logic: event rules, form parsing, formatting, filters
└── hooks/       useNow, useDebouncedValue
```

- **The API is injected through React context.** Component tests render the real app with a fake API.
- **UI rules live in small pure modules.** Examples: "can this be booked?", "can this be cancelled?" and form validation. They are unit-tested directly and the components only display the result.
- **Search ignores stale responses.** Search requests are debounced, and a slow response that arrives after a newer one is thrown away.

## How it was built: TDD

The commit history shows red → green → refactor for each feature:

1. `test(...)`: add failing tests for one behaviour, and run them to watch them fail.
2. `feat(...)` / `fix(...)`: the smallest change that makes them pass.
3. `refactor(...)`: tidy up while the tests stay green. Examples:
   - extracting the search-filter builder
   - sharing the "whole number ≥ 1" rule
   - moving dependency wiring into a container

Example sequence from the log:

```
eb44d74 test(events): add failing tests for searching events
3fcad4d feat(events): search events by name, venue, category, date and price
2fa5eb9 refactor(events): extract search filter building from the repository
015a534 test(bookings): add failing tests for booking tickets
3e22e13 feat(bookings): book tickets atomically
```

Running the real app in a browser turned up two bugs the unit tests could not see:
- "Clear filters" was always shown.
- The search icon was hidden behind the input.

Each got a failing test first where one was possible, then a fix (`08bfe20`, `39baf13`).

## Screenshots

| | |
| --- | --- |
| ![Login](docs/screenshots/01-login.png) **Log in**: demo accounts are shown in development | ![Register](docs/screenshots/02-register.png) **Register** |
| ![Search and filters](docs/screenshots/04-search-filters.png) **Search**: category chip plus filter panel | ![Booking dialog](docs/screenshots/05-booking-dialog.png) **Booking**: running total, capped at seats available |
| ![My bookings](docs/screenshots/06-my-bookings.png) **My bookings**: totals, upcoming, past and cancelled | ![Cancel confirmation](docs/screenshots/07-cancel-confirm.png) **Cancelling** asks first |
| ![Admin table](docs/screenshots/08-admin.png) **Admin**: manage events | ![Edit event](docs/screenshots/09-admin-edit.png) **Admin**: edit form |
| ![Add seats](docs/screenshots/10-admin-add-seats.png) **Admin**: add seats | ![Mobile](docs/screenshots/11-mobile-events.png) **Mobile** layout |

## Test report

The full report, including every test name and coverage per file, is in **[TEST_REPORT.md](TEST_REPORT.md)**. Regenerate it with `node scripts/test-report.mjs`.

| Suite | Tests | Statements | Branches | Functions | Lines |
| --- | ---: | ---: | ---: | ---: | ---: |
| Backend | 150 / 150 ✅ | 98.97% | 94.08% | 100% | 98.93% |
| Frontend | 103 / 103 ✅ | 93.69% | 90.38% | 91.78% | 96.50% |

- **Backend tests** use the real Express app over HTTP, with a fresh in-memory SQLite database for each test (same engine and schema as the app's file database) and a fixed clock. They cover every endpoint, every rule above, the auth edge cases (tampered, expired and `alg: none` tokens) and the database-level guards.
- **Frontend tests** use Testing Library against a fake API, the way a user would: clicking buttons and reading what appears on screen.
- **The browser smoke test** (`e2e/smoke.mjs`) runs through the main flows in a real browser against the real stack.

## My AI Usage

### Tools used
- **Claude Code** (Anthropic), in the Claude desktop app, running the **Claude Opus 5.5** model (Claude Sonnet 5.5 for the final transcript export). It was the only AI tool used.

### How I used it
I directed the build step-by-step across Phases 0–17 using Claude Code (claude-opus-5-5) as a pair programmer:

Phase 0–1 (Setup & Planning): Grouped kata requirements into backend, frontend, process, and deliverables; set up a fresh repository with my commit author identity configured locally for this repo only; designed a SOLID backend architecture using a file-based SQLite database (node:sqlite) rather than in-memory; mapped business rules to test names; and recorded status-code assumptions (400 for malformed/validation input and 409 for state conflicts)

Phase 2–3 (Scaffold & Auth): Scaffolded Express 5 + TypeScript + Vitest + Supertest with a health check, wrote failing auth tests (red) before implementing bcryptjs hashing, JWT issuance (JwtTokenService), and auth/admin middleware (401/403) (green)

Phase 4–5 (Events & Search): Followed red-green cycles for admin event CRUD (integer cents pricing, unique event code on create and update while allowing an event to keep its own code, future start dates, upcoming-only listing) and combined event search (eventSearchQuery.ts) with extracted query building and % / _ LIKE wildcard escaping

Phase 6–8 (Booking, Seats & Cancel): Implemented BEGIN IMMEDIATE atomic booking (SqliteBookingRepository.ts) with available_seats >= ? checks, price-at-booking snapshotting (unchanged when event prices later change), admin seat top-ups (≥ 1, 404 on unknown event), newest-first user booking history, and atomic owner-only/pre-start/non-duplicate cancellation returning seats

Phase 9 (Refactor & Quality): Reviewed SOLID boundaries (moving DUPLICATE_EMAIL_MESSAGE into src/domain/user.ts), ran Vitest coverage, and added an idempotent seed.ts script with an admin, a user, a free event, and a sold-out event

Phase 10–15 (Frontend): Built the React + TypeScript + Tailwind CSS + Vitest + Testing Library SPA test-first—typed API client with 401 logout handling, login/register pages with per-field errors and route guards, live search with filter chips/panel and stale-response handling, booking controls (disabled states for sold-out or started events, inclusive of an event starting right now, 1..availableSeats picker, and live total), My Bookings tabs and cancel confirmation, and Admin CRUD/add-seats/delete flows without clobbering availableSeats during edits

Phase 16–17 (Verification & Deliverables): Seeded the database, ran servers for browser and mobile verification/screenshots, compiled the test report, wrote README.md and the factual AI usage notes, exported the transcript to prompts/ with email and local paths redacted, and created event-ticket-booking.bundle



### Reflection

What did the AI speed up?

Scaffolding the monorepo (backend/ with Express 5, TypeScript, Vitest, Supertest, and Node's built-in node:sqlite driver; frontend/ with React, TypeScript, Tailwind CSS, Vitest, and Testing Library) so I could move straight into test-first feature work.

Generating red-phase test suites and boilerplate repositories/routers across all 17 phases-covering auth (bcrypt + JWT), event CRUD, multi-filter search, atomic bookings/cancellations, and UI views-plus assembling the test report, README.md, and git bundle at the end.

Where did I have to correct or steer it?

Enforcing strict red - green - refactor discipline across every phase (auth middleware, event CRUD, search, booking, add-seats, cancellation, and UI flows) so tests were actually executed and seen failing before implementation, and keeping commits atomic with conventional messages and the Co-Authored-By: Claude Opus 5.5 trailer.

Catching edge cases and data-integrity details that default happy-path code misses: storing money in integer cents, snapshotting unit_price_cents at booking time so later price edits don't alter existing bookings, wrapping seat decrements and cancellations in BEGIN IMMEDIATE transactions (WHERE available_seats >= ? and WHERE status = 'confirmed') to prevent overselling and double refunds, escaping % and _ wildcards in LIKE search queries, aborting stale search requests with AbortController, and keeping availableSeats safe when an admin edits an event.

Keeping architecture boundaries clean (moving DUPLICATE_EMAIL_MESSAGE into the domain so AuthService wouldn't depend on SqliteUserRepository, extracting buildUpcomingEventsQuery out of the repository) and redacting my email and local paths from prompts/transcript.jsonl.

What did I check by hand?

Verified git log to confirm my local repo author identity, conventional commit history, and AI co-author trailers on every AI-assisted commit.

Audited the SQL concurrency queries, status code mappings (400 for malformed/validation input vs. 409 for conflicts like sold-out events, duplicate codes, or double cancellations), and uncovered coverage lines in the Vitest report.

Ran the seeded app locally, walked through all user and admin flows in a real browser across desktop and mobile viewports, and checked the captured screenshots, README.md, and redacted prompts/transcript.jsonl before bundling.

What would I do differently next time?

Lock down exact error payload shapes ({ error: { code, message, details } }) and boundary rules (such as events starting at the exact current timestamp) up front in Phase 1 so backend and frontend tests share the exact contract from the first commit.

Run real-browser verification incrementally after each major UI milestone instead of batching all end-to-end visual checks into Phase 16

## Known limitations

- **Sessions.** Logins use one JWT kept in `localStorage`, with no refresh tokens or server-side logout. A production system would more likely use short-lived tokens with `httpOnly` refresh cookies.
- **Lists.** There is no pagination; fine at kata scale.
- **Seat counts.** `seatsAvailable` is the remaining stock, not the venue's total capacity, so there are no seat maps or ticket types.
- **Payments.** None: bookings are confirmed immediately.
- **Not deployed.** Deployment was optional and has not been done.
