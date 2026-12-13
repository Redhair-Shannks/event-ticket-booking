// End-to-end smoke test of the running app (frontend :5173 → API :4000) in a real browser.
// Needs a freshly seeded database (`npm run seed` in backend/). It cleans up what it creates,
// apart from one throw-away user account and one cancelled booking.
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const BASE = process.env.E2E_BASE_URL ?? 'http://localhost:5173';
const browser = await chromium.launch({ channel: process.env.E2E_BROWSER ?? 'chrome', headless: true });
const step = (msg) => console.log('✓', msg);

async function login(page, email, password) {
  await page.goto(`${BASE}/login`);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Log in' }).click();
  await page.getByRole('heading', { name: /find your next night out/i }).waitFor();
}

const card = (page, name) => page.locator('article').filter({ has: page.getByRole('heading', { name }) });

// --- Customer: register a new account, book, cancel ---------------------------
{
  const page = await (await browser.newContext()).newPage();
  const email = `e2e-${Date.now()}@example.com`;
  await page.goto(`${BASE}/register`);
  await page.getByLabel('Full name').fill('E2E Tester');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill('Secret@123');
  await page.getByLabel('Confirm password').fill('Secret@123');
  await page.getByRole('button', { name: 'Create account' }).click();
  await page.getByRole('heading', { name: /find your next night out/i }).waitFor();
  step('registered a new user and landed on the dashboard');

  const neon = card(page, 'Neon Nights Live');
  const before = await neon.getByText(/seats left/).textContent();
  await neon.getByRole('button', { name: 'Book tickets' }).click();
  await page.getByRole('button', { name: 'Add a ticket' }).click();
  await page.getByRole('button', { name: 'Confirm booking' }).click();
  await page.getByText('Booked 2 tickets').waitFor();
  await page.waitForTimeout(500);
  const after = await neon.getByText(/seats left/).textContent();
  assert.equal(parseInt(after.replace(/\D/g, '')), parseInt(before.replace(/\D/g, '')) - 2);
  step(`booked 2 tickets: "${before}" → "${after}"`);

  const sold = card(page, 'Laugh Riot: Stand-up Special');
  assert.equal(await sold.getByRole('button', { name: 'Sold out' }).isDisabled(), true);
  step('sold-out event has a disabled button');

  await page.getByLabel('Search by event name').fill('derby');
  await page.getByText('1 event', { exact: true }).waitFor();
  step('search by name narrows to 1 event');

  await page.getByRole('link', { name: 'My bookings' }).first().click();
  await page.getByRole('heading', { name: 'Neon Nights Live' }).waitFor();
  await page.getByRole('button', { name: 'Cancel booking for Neon Nights Live' }).click();
  await page.getByRole('button', { name: 'Yes, cancel booking' }).click();
  await page.getByText('Booking cancelled').waitFor();
  await page.getByText('Cancelled', { exact: true }).waitFor();
  step('cancelled the booking; it moved to past & cancelled');

  await page.getByRole('link', { name: 'Events' }).first().click();
  await card(page, 'Neon Nights Live').waitFor();
  assert.equal(await card(page, 'Neon Nights Live').getByText(/seats left/).textContent(), before);
  step('seats returned to the event after cancelling');

  await page.goto(`${BASE}/admin`);
  await page.getByRole('heading', { name: /admins only/i }).waitFor();
  step('customer is kept out of the admin page');
  await page.context().close();
}

// --- Admin: create, add seats, edit, duplicate code, delete --------------------
{
  const page = await (await browser.newContext()).newPage();
  await login(page, 'admin@example.com', 'Admin@12345');
  await page.getByRole('link', { name: 'Manage events' }).first().click();
  await page.getByRole('table').waitFor();

  const fill = async (dialog, values) => {
    for (const [label, value] of Object.entries(values)) await dialog.getByLabel(label).fill(value);
  };
  await page.getByRole('button', { name: 'New event' }).click();
  let dialog = page.getByRole('dialog');
  await fill(dialog, {
    Code: 'e2e-gig',
    Name: 'E2E Gig',
    Venue: 'Test Hall, Pune',
    'Date and time': '2031-05-01T19:00',
    'Price (₹)': '250.50',
    'Seats available': '0',
  });
  await dialog.getByLabel('Category').selectOption('comedy');
  await dialog.getByRole('button', { name: 'Create event' }).click();
  await page.getByText('Event created').waitFor();
  const row = page.getByRole('row').filter({ hasText: 'E2E Gig' });
  await row.getByText('E2E-GIG').waitFor();
  await row.getByText('Sold out').waitFor();
  await row.getByText('₹250.50').waitFor();
  step('created an event (code upper-cased by the API, sold out at 0 seats)');

  await page.getByRole('button', { name: 'New event' }).click();
  dialog = page.getByRole('dialog');
  await fill(dialog, {
    Code: 'E2E-GIG', Name: 'Dup', Venue: 'X', 'Date and time': '2031-05-01T19:00', 'Price (₹)': '1', 'Seats available': '1',
  });
  await dialog.getByRole('button', { name: 'Create event' }).click();
  await dialog.getByRole('alert').getByText(/already exists/).waitFor();
  await page.keyboard.press('Escape');
  step('duplicate code rejected with the API message');

  await row.getByRole('button', { name: 'Add seats to E2E Gig' }).click();
  await page.getByLabel('Seats to add').fill('40');
  await page.getByRole('dialog').getByRole('button', { name: 'Add seats', exact: true }).click();
  await page.getByText('Seats added').waitFor();
  await row.getByText('40', { exact: true }).waitFor();
  step('added 40 seats');

  await row.getByRole('button', { name: 'Edit E2E Gig' }).click();
  dialog = page.getByRole('dialog');
  await dialog.getByLabel(/^Name/).fill('E2E Gig (Late Show)');
  await dialog.getByRole('button', { name: 'Save changes' }).click();
  await page.getByText('Event updated').waitFor();
  const renamed = page.getByRole('row').filter({ hasText: 'E2E Gig (Late Show)' });
  await renamed.getByText('40', { exact: true }).waitFor();
  step('edited the name; seats untouched');

  await renamed.getByRole('button', { name: /^Delete / }).click();
  await page.getByRole('button', { name: 'Yes, delete event' }).click();
  await page.getByText('Event deleted').waitFor();
  assert.equal(await page.getByRole('row').filter({ hasText: 'E2E Gig' }).count(), 0);
  step('deleted the event');
  await page.context().close();
}

await browser.close();
console.log('All end-to-end checks passed');
