# Test report

Generated 2026-12-13 with `node scripts/test-report.mjs` on Node v26.13.1.

**253 / 253 automated tests pass** across both packages.

| Suite | Tests | Statements | Branches | Functions | Lines |
| --- | ---: | ---: | ---: | ---: | ---: |
| backend | 150/150 | 98.97% | 94.08% | 100.00% | 98.93% |
| frontend | 103/103 | 93.69% | 90.38% | 91.78% | 96.50% |

The backend tests run the real Express app over HTTP (Supertest) against a fresh in-memory SQLite
database per test, with a fixed clock. The frontend tests render the app with Testing Library
against a fake API. `server.ts` and the seed script are excluded from backend coverage, and
`main.tsx` from frontend coverage, because they only wire things together.

There is also a browser smoke test against the real running stack: `e2e/smoke.mjs`, run with
`npm run smoke` in `e2e/`. It is described in the README and not counted here.

## Backend (API)

**150 / 150 tests passed** in 14 files · 2.8 s

| Statements | Branches | Functions | Lines |
| ---: | ---: | ---: | ---: |
| 98.97% | 94.08% | 100.00% | 98.93% |

<details><summary>Coverage by file</summary>

| File | Statements | Branches | Functions | Lines |
| --- | ---: | ---: | ---: | ---: |
| src/app.ts | 100.00% | 100.00% | 100.00% | 100.00% |
| src/config.ts | 100.00% | 100.00% | 100.00% | 100.00% |
| src/container.ts | 100.00% | 100.00% | 100.00% | 100.00% |
| src/db/database.ts | 100.00% | 100.00% | 100.00% | 100.00% |
| src/db/schema.ts | 100.00% | 100.00% | 100.00% | 100.00% |
| src/db/SqliteTransactionRunner.ts | 100.00% | 100.00% | 100.00% | 100.00% |
| src/domain/auth.ts | 100.00% | 100.00% | 100.00% | 100.00% |
| src/domain/booking.ts | 100.00% | 100.00% | 100.00% | 100.00% |
| src/domain/clock.ts | 100.00% | 100.00% | 100.00% | 100.00% |
| src/domain/errors.ts | 100.00% | 100.00% | 100.00% | 100.00% |
| src/domain/event.ts | 100.00% | 100.00% | 100.00% | 100.00% |
| src/domain/money.ts | 100.00% | 100.00% | 100.00% | 100.00% |
| src/domain/quantity.ts | 100.00% | 100.00% | 100.00% | 100.00% |
| src/domain/transactions.ts | 100.00% | 100.00% | 100.00% | 100.00% |
| src/domain/user.ts | 100.00% | 100.00% | 100.00% | 100.00% |
| src/http/authentication.ts | 95.00% | 90.00% | 100.00% | 95.00% |
| src/http/errorHandler.ts | 100.00% | 100.00% | 100.00% | 100.00% |
| src/http/params.ts | 100.00% | 100.00% | 100.00% | 100.00% |
| src/http/presenters.ts | 100.00% | 100.00% | 100.00% | 100.00% |
| src/http/routes/authRoutes.ts | 100.00% | 100.00% | 100.00% | 100.00% |
| src/http/routes/bookingRoutes.ts | 100.00% | 100.00% | 100.00% | 100.00% |
| src/http/routes/eventRoutes.ts | 100.00% | 100.00% | 100.00% | 100.00% |
| src/http/schemas/authSchemas.ts | 100.00% | 100.00% | 100.00% | 100.00% |
| src/http/schemas/bookingSchemas.ts | 100.00% | 100.00% | 100.00% | 100.00% |
| src/http/schemas/common.ts | 100.00% | 100.00% | 100.00% | 100.00% |
| src/http/schemas/eventSchemas.ts | 100.00% | 100.00% | 100.00% | 100.00% |
| src/http/validation.ts | 100.00% | 83.33% | 100.00% | 100.00% |
| src/repositories/SqliteBookingRepository.ts | 100.00% | 100.00% | 100.00% | 100.00% |
| src/repositories/SqliteEventRepository.ts | 96.36% | 84.37% | 100.00% | 95.74% |
| src/repositories/SqliteUserRepository.ts | 91.66% | 83.33% | 100.00% | 91.66% |
| src/security/BcryptPasswordHasher.ts | 100.00% | 100.00% | 100.00% | 100.00% |
| src/security/JwtTokenService.ts | 100.00% | 75.00% | 100.00% | 100.00% |
| src/services/AuthService.ts | 100.00% | 100.00% | 100.00% | 100.00% |
| src/services/BookingService.ts | 100.00% | 95.00% | 100.00% | 100.00% |
| src/services/EventService.ts | 100.00% | 100.00% | 100.00% | 100.00% |

</details>

<details><summary>Every test</summary>

**tests/addSeats.test.ts**

- ✅ POST /api/events/:id/add-seats › increases the seats available and returns the updated event
- ✅ POST /api/events/:id/add-seats › makes a sold-out event bookable again
- ✅ POST /api/events/:id/add-seats › rejects zero seats with a 400 and leaves the seats alone
- ✅ POST /api/events/:id/add-seats › rejects negative seats with a 400 and leaves the seats alone
- ✅ POST /api/events/:id/add-seats › rejects fractional seats with a 400 and leaves the seats alone
- ✅ POST /api/events/:id/add-seats › rejects seats as text with a 400 and leaves the seats alone
- ✅ POST /api/events/:id/add-seats › rejects no seat count with a 400 and leaves the seats alone
- ✅ POST /api/events/:id/add-seats › answers 404 for an unknown event
- ✅ POST /api/events/:id/add-seats › is forbidden for non-admin users

**tests/auth.test.ts**

- ✅ Auth API › POST /api/auth/register › creates a user and returns a token with the public profile
- ✅ Auth API › POST /api/auth/register › never returns the password or its hash
- ✅ Auth API › POST /api/auth/register › stores a bcrypt hash instead of the plain password
- ✅ Auth API › POST /api/auth/register › normalises the email to lower case and trims whitespace
- ✅ Auth API › POST /api/auth/register › ignores any attempt to self-assign the admin role
- ✅ Auth API › POST /api/auth/register › rejects an email that is already registered, ignoring case
- ✅ Auth API › POST /api/auth/register › rejects missing name with a 400 naming the field
- ✅ Auth API › POST /api/auth/register › rejects blank name with a 400 naming the field
- ✅ Auth API › POST /api/auth/register › rejects invalid email with a 400 naming the field
- ✅ Auth API › POST /api/auth/register › rejects short password with a 400 naming the field
- ✅ Auth API › POST /api/auth/login › returns a signed token identifying the user and their role
- ✅ Auth API › POST /api/auth/login › accepts the email in any letter case
- ✅ Auth API › POST /api/auth/login › rejects a wrong password without revealing which part was wrong
- ✅ Auth API › POST /api/auth/login › rejects an unknown email with the same message
- ✅ Auth API › POST /api/auth/login › rejects a request without credentials

**tests/authentication.test.ts**

- ✅ Authentication middleware (via GET /api/auth/me) › returns the current user for a valid bearer token
- ✅ Authentication middleware (via GET /api/auth/me) › rejects a request without an Authorization header
- ✅ Authentication middleware (via GET /api/auth/me) › rejects a malformed Authorization header (Token abc)
- ✅ Authentication middleware (via GET /api/auth/me) › rejects a malformed Authorization header (Bearer)
- ✅ Authentication middleware (via GET /api/auth/me) › rejects a malformed Authorization header (Bearer    )
- ✅ Authentication middleware (via GET /api/auth/me) › rejects a token signed with a different secret
- ✅ Authentication middleware (via GET /api/auth/me) › rejects an expired token
- ✅ Authentication middleware (via GET /api/auth/me) › rejects a valid token whose user no longer exists

**tests/booking.test.ts**

- ✅ POST /api/events/:id/book › confirms the booking and records who, what, how many, the total and when
- ✅ POST /api/events/:id/book › reduces the seats available by the number of tickets
- ✅ POST /api/events/:id/book › computes the total in exact cents
- ✅ POST /api/events/:id/book › allows booking every remaining seat
- ✅ POST /api/events/:id/book › rejects zero tickets with a 400 and leaves the seats alone
- ✅ POST /api/events/:id/book › rejects negative tickets with a 400 and leaves the seats alone
- ✅ POST /api/events/:id/book › rejects fractional tickets with a 400 and leaves the seats alone
- ✅ POST /api/events/:id/book › rejects tickets as text with a 400 and leaves the seats alone
- ✅ POST /api/events/:id/book › rejects null tickets with a 400 and leaves the seats alone
- ✅ POST /api/events/:id/book › rejects no ticket count with a 400 and leaves the seats alone
- ✅ POST /api/events/:id/book › rejects more tickets than seats available and leaves the seats alone
- ✅ POST /api/events/:id/book › says plainly when an event is sold out
- ✅ POST /api/events/:id/book › refuses to book an event that has already started
- ✅ POST /api/events/:id/book › never oversells when requests race for the last seats
- ✅ POST /api/events/:id/book › answers 404 for an unknown event
- ✅ POST /api/events/:id/book › requires authentication

**tests/cancelBooking.test.ts**

- ✅ POST /api/bookings/:id/cancel › marks the booking cancelled and records when
- ✅ POST /api/bookings/:id/cancel › returns the tickets to the seats available
- ✅ POST /api/bookings/:id/cancel › shows up as cancelled in the user’s bookings
- ✅ POST /api/bookings/:id/cancel › only lets the person who booked cancel it
- ✅ POST /api/bookings/:id/cancel › does not let an admin cancel someone else’s booking either
- ✅ POST /api/bookings/:id/cancel › cannot cancel the same booking twice
- ✅ POST /api/bookings/:id/cancel › cannot cancel once the event has started
- ✅ POST /api/bookings/:id/cancel › answers 404 for an unknown booking
- ✅ POST /api/bookings/:id/cancel › rejects a malformed booking id
- ✅ POST /api/bookings/:id/cancel › requires authentication

**tests/config.test.ts**

- ✅ loadConfig › falls back to sensible local-development defaults
- ✅ loadConfig › reads overrides from the environment
- ✅ loadConfig › refuses to start in production with the development JWT secret

**tests/events.test.ts**

- ✅ Events API › POST /api/events › lets an admin create an event with all its details
- ✅ Events API › POST /api/events › stores the event code in upper case without surrounding spaces
- ✅ Events API › POST /api/events › converts a start time with a UTC offset to UTC
- ✅ Events API › POST /api/events › allows free events and events with no seats yet
- ✅ Events API › POST /api/events › requires authentication
- ✅ Events API › POST /api/events › is forbidden for non-admin users
- ✅ Events API › POST /api/events › rejects a code that is already used, ignoring letter case
- ✅ Events API › POST /api/events › rejects an event that would start in the past
- ✅ Events API › POST /api/events › rejects missing code with a 400 naming the field
- ✅ Events API › POST /api/events › rejects code with spaces inside with a 400 naming the field
- ✅ Events API › POST /api/events › rejects missing name with a 400 naming the field
- ✅ Events API › POST /api/events › rejects blank venue with a 400 naming the field
- ✅ Events API › POST /api/events › rejects unknown category with a 400 naming the field
- ✅ Events API › POST /api/events › rejects date without a time zone with a 400 naming the field
- ✅ Events API › POST /api/events › rejects unparseable date with a 400 naming the field
- ✅ Events API › POST /api/events › rejects negative price with a 400 naming the field
- ✅ Events API › POST /api/events › rejects price with fractions of a cent with a 400 naming the field
- ✅ Events API › POST /api/events › rejects price as text with a 400 naming the field
- ✅ Events API › POST /api/events › rejects negative seats with a 400 naming the field
- ✅ Events API › POST /api/events › rejects fractional seats with a 400 naming the field
- ✅ Events API › GET /api/events › requires authentication
- ✅ Events API › GET /api/events › lists upcoming events, soonest first
- ✅ Events API › GET /api/events › leaves out events that have already started
- ✅ Events API › GET /api/events › returns an empty list when nothing is scheduled
- ✅ Events API › GET /api/events/:id › returns a single event
- ✅ Events API › GET /api/events/:id › answers 404 for an unknown event
- ✅ Events API › GET /api/events/:id › rejects the malformed id abc with a 400
- ✅ Events API › GET /api/events/:id › rejects the malformed id 0 with a 400
- ✅ Events API › GET /api/events/:id › rejects the malformed id -3 with a 400
- ✅ Events API › GET /api/events/:id › rejects the malformed id 1.5 with a 400
- ✅ Events API › PUT /api/events/:id › lets an admin change some of the details, keeping the rest
- ✅ Events API › PUT /api/events/:id › persists the change
- ✅ Events API › PUT /api/events/:id › allows an event to keep its own code
- ✅ Events API › PUT /api/events/:id › rejects taking another event’s code
- ✅ Events API › PUT /api/events/:id › rejects moving the event into the past
- ✅ Events API › PUT /api/events/:id › rejects an empty update
- ✅ Events API › PUT /api/events/:id › validates the fields it is given
- ✅ Events API › PUT /api/events/:id › answers 404 for an unknown event
- ✅ Events API › PUT /api/events/:id › is forbidden for non-admin users
- ✅ Events API › DELETE /api/events/:id › lets an admin delete an event
- ✅ Events API › DELETE /api/events/:id › answers 404 for an unknown event
- ✅ Events API › DELETE /api/events/:id › is forbidden for non-admin users

**tests/eventSearch.test.ts**

- ✅ GET /api/events/search › returns every upcoming event, soonest first, when no filter is given
- ✅ GET /api/events/search › matches part of the name, ignoring case
- ✅ GET /api/events/search › matches part of the venue, ignoring case
- ✅ GET /api/events/search › filters by category
- ✅ GET /api/events/search › filters by a date range, with date-only bounds covering whole days
- ✅ GET /api/events/search › accepts full ISO date-times as bounds
- ✅ GET /api/events/search › filters by an inclusive price range
- ✅ GET /api/events/search › combines filters
- ✅ GET /api/events/search › ignores empty filter values
- ✅ GET /api/events/search › never returns events that have already started
- ✅ GET /api/events/search › treats SQL wildcards in the text literally
- ✅ GET /api/events/search › rejects an unknown category with a 400
- ✅ GET /api/events/search › rejects a malformed date with a 400
- ✅ GET /api/events/search › rejects a non-numeric price with a 400
- ✅ GET /api/events/search › rejects a negative price with a 400
- ✅ GET /api/events/search › rejects a minimum price above the maximum with a 400
- ✅ GET /api/events/search › rejects a start date after the end date with a 400
- ✅ GET /api/events/search › requires authentication

**tests/health.test.ts**

- ✅ GET /api/health › reports that the API is up
- ✅ GET /api/health › answers unknown API routes with a JSON 404
- ✅ GET /api/health › rejects a malformed JSON body with a 400

**tests/infrastructure.test.ts**

- ✅ openDatabase with a file › creates missing folders and keeps data between connections
- ✅ SqliteEventRepository database-level guards › turns a duplicate code on insert into a ConflictError
- ✅ SqliteEventRepository database-level guards › turns a duplicate code on update into a ConflictError
- ✅ SqliteEventRepository database-level guards › reports missing events on update and when adding seats
- ✅ domain helpers › uses the singular for a single remaining seat
- ✅ domain helpers › rejects 0 as a positive whole number
- ✅ domain helpers › rejects -1 as a positive whole number
- ✅ domain helpers › rejects 1.5 as a positive whole number
- ✅ domain helpers › rejects NaN as a positive whole number
- ✅ domain helpers › reads the real time from the system clock
- ✅ errorHandler › hides unexpected errors behind a generic 500

**tests/myBookings.test.ts**

- ✅ GET /api/bookings/me › lists the current user’s bookings, newest first, with their events
- ✅ GET /api/bookings/me › does not show other people’s bookings
- ✅ GET /api/bookings/me › keeps the price paid even if the event price changes later
- ✅ GET /api/bookings/me › drops bookings whose event has been deleted
- ✅ GET /api/bookings/me › requires authentication

**tests/repositories/SqliteUserRepository.test.ts**

- ✅ SqliteUserRepository › turns a duplicate email at the database level into a ConflictError
- ✅ SqliteUserRepository › returns undefined for an unknown user

**tests/security/JwtTokenService.test.ts**

- ✅ JwtTokenService › round-trips the user id and role
- ✅ JwtTokenService › rejects a token that is not a JWT
- ✅ JwtTokenService › rejects a token with an unknown role
- ✅ JwtTokenService › rejects a token without a numeric subject
- ✅ JwtTokenService › rejects an unsigned token even if the payload looks right

**tests/services/BookingService.test.ts**

- ✅ BookingService (paths HTTP tests cannot reach) › reports a conflict when the seats are taken between the check and the reservation
- ✅ BookingService (paths HTTP tests cannot reach) › does not return seats twice when a concurrent cancel got there first
- ✅ BookingService (paths HTTP tests cannot reach) › gives the seats back if the booking cannot be stored

</details>

## Frontend (React SPA)

**103 / 103 tests passed** in 12 files · 7.5 s

| Statements | Branches | Functions | Lines |
| ---: | ---: | ---: | ---: |
| 93.69% | 90.38% | 91.78% | 96.50% |

<details><summary>Coverage by file</summary>

| File | Statements | Branches | Functions | Lines |
| --- | ---: | ---: | ---: | ---: |
| src/api/ApiContext.tsx | 83.33% | 50.00% | 100.00% | 100.00% |
| src/api/client.ts | 97.05% | 95.23% | 90.00% | 100.00% |
| src/api/endpoints.ts | 100.00% | 100.00% | 100.00% | 100.00% |
| src/api/types.ts | 100.00% | 100.00% | 100.00% | 100.00% |
| src/App.tsx | 100.00% | 100.00% | 100.00% | 100.00% |
| src/AppProviders.tsx | 100.00% | 100.00% | 100.00% | 100.00% |
| src/auth/AuthContext.tsx | 94.87% | 87.50% | 93.75% | 97.14% |
| src/auth/guards.tsx | 94.73% | 91.66% | 100.00% | 100.00% |
| src/auth/tokenStore.ts | 100.00% | 100.00% | 100.00% | 100.00% |
| src/components/admin/AddSeatsDialog.tsx | 80.00% | 50.00% | 100.00% | 80.00% |
| src/components/admin/EventFormDialog.tsx | 93.93% | 87.50% | 81.81% | 100.00% |
| src/components/BookingCard.tsx | 100.00% | 100.00% | 100.00% | 100.00% |
| src/components/BookingDialog.tsx | 90.32% | 84.61% | 87.50% | 96.42% |
| src/components/CategoryBadge.tsx | 100.00% | 100.00% | 100.00% | 100.00% |
| src/components/EventCard.tsx | 100.00% | 83.33% | 100.00% | 100.00% |
| src/components/EventFilters.tsx | 92.85% | 100.00% | 90.00% | 90.90% |
| src/components/Layout.tsx | 83.33% | 100.00% | 71.42% | 81.81% |
| src/components/Logo.tsx | 100.00% | 100.00% | 100.00% | 100.00% |
| src/components/Toast.tsx | 72.00% | 62.50% | 53.84% | 85.00% |
| src/components/ui/Alert.tsx | 100.00% | 100.00% | 100.00% | 100.00% |
| src/components/ui/Button.tsx | 100.00% | 100.00% | 100.00% | 100.00% |
| src/components/ui/ConfirmDialog.tsx | 100.00% | 100.00% | 100.00% | 100.00% |
| src/components/ui/Modal.tsx | 93.75% | 75.00% | 100.00% | 100.00% |
| src/components/ui/Spinner.tsx | 100.00% | 100.00% | 100.00% | 100.00% |
| src/components/ui/TextField.tsx | 100.00% | 100.00% | 100.00% | 100.00% |
| src/hooks/useDebouncedValue.ts | 100.00% | 100.00% | 100.00% | 100.00% |
| src/hooks/useNow.ts | 87.50% | 100.00% | 80.00% | 100.00% |
| src/lib/categories.ts | 100.00% | 100.00% | 100.00% | 100.00% |
| src/lib/cn.ts | 100.00% | 100.00% | 100.00% | 100.00% |
| src/lib/errors.ts | 100.00% | 100.00% | 100.00% | 100.00% |
| src/lib/eventForm.ts | 97.05% | 95.23% | 100.00% | 100.00% |
| src/lib/eventRules.ts | 100.00% | 100.00% | 100.00% | 100.00% |
| src/lib/filters.ts | 81.81% | 87.50% | 100.00% | 81.81% |
| src/lib/format.ts | 100.00% | 100.00% | 100.00% | 100.00% |
| src/pages/AdminPage.tsx | 95.74% | 93.10% | 95.23% | 97.72% |
| src/pages/AuthLayout.tsx | 100.00% | 100.00% | 100.00% | 100.00% |
| src/pages/EventsPage.tsx | 88.23% | 78.57% | 87.50% | 93.75% |
| src/pages/LoginPage.tsx | 100.00% | 100.00% | 100.00% | 100.00% |
| src/pages/MyBookingsPage.tsx | 97.05% | 85.71% | 100.00% | 96.77% |
| src/pages/NotFoundPage.tsx | 100.00% | 100.00% | 100.00% | 100.00% |
| src/pages/RegisterPage.tsx | 92.85% | 87.50% | 83.33% | 96.00% |

</details>

<details><summary>Every test</summary>

**src/api/client.test.ts**

- ✅ ApiClient › sends JSON with the bearer token and returns the parsed body
- ✅ ApiClient › sends no Authorization header when logged out
- ✅ ApiClient › resolves to undefined for 204 No Content
- ✅ ApiClient › throws an ApiError carrying the server’s message, code and field details
- ✅ ApiClient › falls back to a generic message when the error body is not JSON
- ✅ ApiClient › turns a network failure into a friendly ApiError
- ✅ ApiClient › reports an expired session when a request with a token gets a 401
- ✅ ApiClient › does not treat a failed login (no token) as an expired session
- ✅ toSearchQuery › includes only the filters that are filled in
- ✅ toSearchQuery › turns calendar dates into whole-day ISO bounds and passes prices through
- ✅ createApi › maps each operation to the documented endpoint

**src/App.test.tsx**

- ✅ App routing and session handling › sends a visitor without a session to the login page
- ✅ App routing and session handling › restores a stored session and shows the events dashboard
- ✅ App routing and session handling › hides the admin area from ordinary users
- ✅ App routing and session handling › shows admins a link to manage events
- ✅ App routing and session handling › returns to the login page with a notice when the session expires
- ✅ App routing and session handling › shows a friendly page for unknown routes
- ✅ App routing and session handling › logs out, forgetting the stored session
- ✅ App routing and session handling › opens a mobile menu that closes after choosing a page

**src/components/BookingDialog.test.tsx**

- ✅ BookingDialog › starts at one ticket and shows the total
- ✅ BookingDialog › steps the count between 1 and the seats available, updating the total
- ✅ BookingDialog › rejects a typed count above the seats available
- ✅ BookingDialog › rejects a blank or zero count
- ✅ BookingDialog › confirms with the chosen number of tickets
- ✅ BookingDialog › keeps the dialog open and shows the server’s reason when booking fails
- ✅ BookingDialog › closes when the user cancels

**src/components/EventCard.test.tsx**

- ✅ EventCard › shows the event’s key details
- ✅ EventCard › lets the user book an available event
- ✅ EventCard › disables booking for a sold-out event and says why
- ✅ EventCard › disables booking for an event that has already started

**src/lib/errors.test.ts**

- ✅ errorMessage › shows the API's own message
- ✅ errorMessage › hides unexpected errors behind a generic message

**src/lib/eventForm.test.ts**

- ✅ parseEventForm › turns valid form values into an API payload
- ✅ parseEventForm › reports every missing field at once
- ✅ parseEventForm › rejects the code "AB"
- ✅ parseEventForm › rejects the code "has space"
- ✅ parseEventForm › rejects the code "AAAAAAAAAAAAAAAAAAAAA"
- ✅ parseEventForm › rejects the code "emoji🎟"
- ✅ parseEventForm › rejects a start time that is not in the future
- ✅ parseEventForm › rejects the price "-1"
- ✅ parseEventForm › rejects the price "10.999"
- ✅ parseEventForm › rejects the price "100001"
- ✅ parseEventForm › rejects the price "abc"
- ✅ parseEventForm › accepts a free event
- ✅ parseEventForm › rejects the seat count "2.5"
- ✅ parseEventForm › rejects the seat count "-3"
- ✅ parseEventForm › rejects the seat count "1000001"
- ✅ eventToFormValues › prefills the form from an event, in local time
- ✅ toUpdatePayload › leaves seats out when they were not edited, so concurrent bookings are not overwritten
- ✅ toUpdatePayload › includes seats when the admin changed them
- ✅ parseSeatsToAdd › accepts a whole number of at least 1
- ✅ parseSeatsToAdd › rejects ""
- ✅ parseSeatsToAdd › rejects "0"
- ✅ parseSeatsToAdd › rejects "-2"
- ✅ parseSeatsToAdd › rejects "1.5"
- ✅ parseSeatsToAdd › rejects "ten"

**src/lib/eventRules.test.ts**

- ✅ hasStarted › is false before the start time and true from the start time on
- ✅ bookingAvailability › allows booking up to the seats available for a future event
- ✅ bookingAvailability › blocks a sold-out event
- ✅ bookingAvailability › blocks an event that has started, even if seats remain
- ✅ canCancel › allows cancelling a confirmed booking before the event starts
- ✅ canCancel › does not allow cancelling a booking that is already cancelled
- ✅ canCancel › does not allow cancelling once the event has started
- ✅ seatsLabel › describes 0 seats as "Sold out"
- ✅ seatsLabel › describes 1 seats as "1 seat left"
- ✅ seatsLabel › describes 37 seats as "37 seats left"
- ✅ seatsLabel › describes 1200 seats as "1,200 seats left"

**src/lib/format.test.ts**

- ✅ formatPrice › shows free events as "Free"
- ✅ formatPrice › formats whole rupee amounts without decimals, with Indian digit grouping
- ✅ formatPrice › keeps two decimals for amounts with paise
- ✅ formatDateTime › includes weekday, date, month, year and time
- ✅ dateBadge › splits a date into the parts shown on an event card
- ✅ datetime-local conversion › turns an ISO string into a datetime-local input value in local time
- ✅ datetime-local conversion › turns a datetime-local input value back into an ISO string
- ✅ dayBoundaryToIso › maps a calendar date to the start or end of that local day

**src/pages/AdminPage.test.tsx**

- ✅ Admin: manage events › lists events with their code, seats and price
- ✅ Admin: manage events › creates an event from the form
- ✅ Admin: manage events › flags missing fields before calling the API
- ✅ Admin: manage events › shows a duplicate-code error from the API
- ✅ Admin: manage events › edits an event with the form prefilled
- ✅ Admin: manage events › adds seats to an event
- ✅ Admin: manage events › deletes an event after confirmation

**src/pages/AuthPages.test.tsx**

- ✅ Login page › logs the user in and opens the events dashboard
- ✅ Login page › shows the server’s message when the credentials are wrong
- ✅ Login page › links to registration
- ✅ Register page › creates the account and signs the user in
- ✅ Register page › catches mismatched passwords before calling the API
- ✅ Register page › shows field errors returned by the API next to the field

**src/pages/EventsPage.test.tsx**

- ✅ Events dashboard › lists upcoming events with a count
- ✅ Events dashboard › books tickets and refreshes the list
- ✅ Events dashboard › searches by name as the user types
- ✅ Events dashboard › filters by category with a single click
- ✅ Events dashboard › filters by venue, dates and price range
- ✅ Events dashboard › explains contradictory filters instead of searching
- ✅ Events dashboard › shows an empty state and lets the user clear the filters
- ✅ Events dashboard › offers “Clear filters” only while a filter is set

**src/pages/MyBookingsPage.test.tsx**

- ✅ My bookings page › lists every booking with its tickets, total and status
- ✅ My bookings page › offers Cancel only on bookings that can still be cancelled
- ✅ My bookings page › summarises active bookings, tickets and spend, ignoring cancellations
- ✅ My bookings page › cancels a booking after confirmation and refreshes the list
- ✅ My bookings page › keeps the booking when the user changes their mind
- ✅ My bookings page › shows why a cancellation failed
- ✅ My bookings page › invites the user to browse events when they have no bookings

</details>
