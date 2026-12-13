// Captures README screenshots of the running app (frontend on :5173, API on :4000).
import { chromium } from 'playwright-core';
import path from 'node:path';

const OUT = process.argv[2] ?? '../docs/screenshots';
const BASE = process.env.E2E_BASE_URL ?? 'http://localhost:5173';

const browser = await chromium.launch({ channel: process.env.E2E_BROWSER ?? 'chrome', headless: true });
const shot = (page, name, opts = {}) => page.screenshot({ path: path.join(OUT, `${name}.png`), ...opts });

async function login(page, email, password) {
  await page.goto(`${BASE}/login`);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Log in' }).click();
  await page.getByRole('heading', { name: /find your next night out/i }).waitFor();
  await page.mouse.move(1, 1);
  await page.waitForTimeout(600);
}

// Desktop: customer journey
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });
  const page = await context.newPage();

  await page.goto(`${BASE}/login`);
  await page.getByRole('heading', { name: /welcome back/i }).waitFor();
  await page.waitForTimeout(400);
  await shot(page, '01-login');

  await page.goto(`${BASE}/register`);
  await page.getByRole('heading', { name: /create your account/i }).waitFor();
  await page.waitForTimeout(300);
  await shot(page, '02-register');

  await login(page, 'user@example.com', 'User@12345');
  await shot(page, '03-events');

  await page.getByRole('button', { name: /^filters/i }).click();
  await page.getByRole('button', { name: 'Theatre', exact: true }).click();
  await page.getByLabel('Max price (₹)').fill('1500');
  await page.waitForTimeout(900);
  await shot(page, '04-search-filters');
  await page.getByRole('button', { name: /clear filters/i }).click();
  await page.waitForTimeout(900);

  await page.getByRole('button', { name: 'Book tickets' }).first().click();
  await page.getByRole('button', { name: 'Add a ticket' }).click();
  await page.waitForTimeout(300);
  await shot(page, '05-booking-dialog');
  await page.keyboard.press('Escape');

  await page.getByRole('link', { name: 'My bookings' }).first().click();
  await page.getByRole('heading', { name: 'My bookings' }).waitFor();
  await page.waitForTimeout(600);
  await shot(page, '06-my-bookings', { fullPage: true });

  await page.getByRole('button', { name: /^cancel booking for/i }).first().click();
  await page.waitForTimeout(300);
  await shot(page, '07-cancel-confirm');
  await page.keyboard.press('Escape');
  await context.close();
}

// Desktop: admin
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });
  const page = await context.newPage();
  await login(page, 'admin@example.com', 'Admin@12345');
  await page.getByRole('link', { name: 'Manage events' }).first().click();
  await page.getByRole('table').waitFor();
  await page.waitForTimeout(500);
  await shot(page, '08-admin', { fullPage: true });

  await page.getByRole('button', { name: /^edit /i }).first().click();
  await page.waitForTimeout(300);
  await shot(page, '09-admin-edit');
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: /^add seats to /i }).nth(1).click();
  await page.getByLabel('Seats to add').fill('50');
  await page.waitForTimeout(300);
  await shot(page, '10-admin-add-seats');
  await page.keyboard.press('Escape');
  await context.close();
}

// Mobile
{
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    colorScheme: 'dark',
  });
  const page = await context.newPage();
  await login(page, 'user@example.com', 'User@12345');
  await shot(page, '11-mobile-events');
  await page.getByRole('button', { name: 'Open menu' }).click();
  await page.waitForTimeout(300);
  await shot(page, '12-mobile-menu');
  await context.close();
}

await browser.close();
console.log('Screenshots written to', OUT);
