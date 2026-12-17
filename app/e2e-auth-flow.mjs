/* eslint-disable no-console, unicorn/consistent-function-scoping */
// E2E: register -> login -> dashboard -> logout -> guard (httpOnly cookie flow)
// Run: node e2e-auth-flow.mjs  (needs frontend :3000 + backend :8000 up)
import { chromium } from 'playwright';
import fs from 'node:fs';

const APP = 'http://localhost:3000';
const results = [];
const stamp = Date.now();
const EMAIL = `e2e-${stamp}@example.com`;
const PASSWORD = 'password123';

function step(name, status, detail) {
  results.push({ name, status, detail });
  console.log(`[${status}] ${name} — ${detail}`);
}

const browser = await chromium.launch({ headless: true });
try {
  const ctx = await browser.newContext({ baseURL: APP });
  const page = await ctx.newPage();
  // Give dev server time to compile routes on first visit
  page.setDefaultTimeout(45000);

  async function fillEmail(value) {
    await page.waitForSelector('#email', { state: 'visible', timeout: 10000 });
    // A value written before hydration is discarded when React attaches; the form
    // then reports "invalid email" and the step measures the wrong thing.
    await page.waitForFunction(
      () => {
        const form = document.querySelector('form');
        return !!form && Object.keys(form).some((k) => k.startsWith('__reactProps$'));
      },
      undefined,
      { timeout: 15000 }
    );
    // `fill` replaces; `type` appends, and a field that already had text produced
    // an "invalid email" validation error that looked like a credentials error.
    await page.fill('#email', value);
  }

  // ---- 0. Guard: unauthenticated dashboard redirects to sign-in
  await page.goto('/dashboard/overview', { waitUntil: 'domcontentloaded' });
  const u0 = new URL(page.url());
  step(
    'guard-unauth',
    u0.pathname.startsWith('/auth/sign-in') ? 'PASS' : 'FAIL',
    `landed on ${u0.pathname}${u0.search}`
  );

  // ---- 1. Register via UI (auto-login on success)
  await page.goto('/auth/sign-up', { waitUntil: 'domcontentloaded' });
  // Wait for React to attach to the form. Clicking before that submits natively
  // and (with a GET form) puts the credentials in the URL — this script caught
  // exactly that on 11/12/2026, and AuthForm now declares method='post' so the
  // worst case keeps them in the body instead.
  await page.waitForFunction(() => {
    const form = document.querySelector('form');
    return !!form && Object.keys(form).some((k) => k.startsWith('__reactProps$'));
  });
  await fillEmail(EMAIL);
  await page.locator('input[type=password]').first().fill(PASSWORD);
  await page.locator('input[type=password]').nth(1).fill(PASSWORD);
  await Promise.all([
    // A brand-new account has no workspace yet, so the dashboard layout sends it
    // to `/onboarding` — that is the product's rule, not a failure. Accept either
    // and assert what actually landed below.
    page.waitForURL(/\/(onboarding|dashboard)/, { timeout: 20000 }),
    page
      .getByRole('button', { name: /sign up/i })
      .first()
      .click()
  ]);
  await page.waitForLoadState('domcontentloaded');
  const dashUrl = new URL(page.url()).pathname;
  const landed = dashUrl.startsWith('/onboarding') || dashUrl.startsWith('/dashboard');
  step('register-auto-login', landed ? 'PASS' : 'FAIL', `after register at ${dashUrl}`);
  step(
    'no-credentials-in-url',
    /password|token=/i.test(page.url()) ? 'FAIL' : 'PASS',
    new URL(page.url()).search || 'no query string'
  );

  // ---- 2. httpOnly cookie present, no token in JS storage
  const cookies = await ctx.cookies(APP);
  const sessionCookie = cookies.find((c) => c.name === 'session_token');
  const cookieOk = sessionCookie && sessionCookie.httpOnly && sessionCookie.path === '/';
  step(
    'cookie-httpOnly',
    cookieOk ? 'PASS' : 'FAIL',
    sessionCookie
      ? `httpOnly=${sessionCookie.httpOnly} sameSite=${sessionCookie.sameSite}`
      : 'no session_token cookie'
  );

  const tokenLeak = await page.evaluate(() => {
    const scan = (store) => Object.keys(store).filter((k) => /token|jwt|access|refresh/i.test(k));
    return [...scan(localStorage), ...scan(sessionStorage)];
  });
  step(
    'no-token-in-js-storage',
    tokenLeak.length === 0 ? 'PASS' : 'FAIL',
    tokenLeak.join(',') || 'clean'
  );

  // ---- 2b. A new account has no workspace, so the dashboard sends it to
  // onboarding and there is no account menu yet. Create the workspace through the
  // app's own BFF (the browser context carries the session cookie) — the same
  // thing onboarding does — and retry until the shell renders. The redirect is
  // client-side, so the URL can still read /dashboard for a moment; polling the
  // selector instead of the URL is what makes this deterministic.
  await page.goto('/dashboard/overview', { waitUntil: 'domcontentloaded' });
  let createdWorkspace = false;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    if (new URL(page.url()).pathname.startsWith('/onboarding') && !createdWorkspace) {
      const created = await page.request.post('/api/workspace', {
        data: { name: `e2e-${stamp}`, slug: `e2e-${stamp}`, description: 'e2e' }
      });
      createdWorkspace = true;
      step(
        'onboarding-workspace',
        created.ok() ? 'PASS' : 'FAIL',
        `POST /api/workspace -> ${created.status()}`
      );
      await page.goto('/dashboard/overview', { waitUntil: 'domcontentloaded' });
    }
    try {
      await page.waitForSelector('[aria-label="Account menu"]', { timeout: 8000 });
      break;
    } catch {
      /* still redirecting; one more pass */
    }
  }

  // ---- 3. Dashboard renders with user menu and shows user's name
  await page.waitForSelector('[aria-label="Account menu"]', { timeout: 15000 });
  await page.click('[aria-label="Account menu"]');
  const userName = await page
    .locator('text=' + EMAIL.split('@')[0])
    .first()
    .innerText()
    .catch(() => '');
  const userEmail = await page
    .locator('text=' + EMAIL)
    .first()
    .innerText()
    .catch(() => '');
  step(
    'dashboard-renders-user',
    userName.length > 0 || userEmail.length > 0 ? 'PASS' : 'FAIL',
    `name: "${userName.slice(0, 40)}" email: "${userEmail.slice(0, 60)}"`
  );

  // ---- 4. Logout via user menu (dropdown already open from step 3)
  // The default locale is Vietnamese, so label text is not a stable selector.
  // The menu can have closed between reading the name and clicking (any scroll or
  // focus move closes a dropdown); open it explicitly rather than assuming.
  if ((await page.locator('[role="menuitem"]').count()) === 0) {
    await page.click('[aria-label="Account menu"]');
    await page.waitForSelector('[role="menuitem"]', { timeout: 10000 });
  }
  // The default locale is Vietnamese, so match both spellings rather than text.
  await page.getByRole('menuitem', { name: /(log out|đăng xuất)/i }).click();
  await page.waitForURL(/\/auth\/sign-in/, { timeout: 15000 });
  step('logout-redirects', 'PASS', `now at ${new URL(page.url()).pathname}`);

  // ---- 5. Cookie cleared after logout
  const cookiesAfterLogout = await ctx.cookies(APP);
  const stillHasSession = cookiesAfterLogout.some(
    (c) => c.name === 'session_token' && c.value !== ''
  );
  step(
    'cookie-cleared',
    stillHasSession ? 'FAIL' : 'PASS',
    stillHasSession ? 'session_token survived logout' : 'session_token gone'
  );

  // ---- 6. Protected route blocked again
  await page.goto('/dashboard/overview', { waitUntil: 'domcontentloaded' });
  const u6 = new URL(page.url());
  step(
    'guard-after-logout',
    u6.pathname.startsWith('/auth/sign-in') ? 'PASS' : 'FAIL',
    `landed on ${u6.pathname}`
  );

  // ---- 7. Login with wrong password -> visible error
  await page.goto('/auth/sign-in', { waitUntil: 'domcontentloaded' });
  await fillEmail(EMAIL);
  await page.locator('input[type=password]').first().fill('wrongpassword');
  await page.locator('form button[type=submit]').first().click();
  await page.waitForSelector('[role="alert"]', { timeout: 10000 });
  await page.waitForFunction(
    () => (document.querySelector('[role="alert"]')?.textContent ?? '').trim().length > 0,
    undefined,
    { timeout: 5000 }
  );
  const errText = (await page.locator('[role="alert"]').first().innerText()).trim();
  // A client-side validation error is not the thing being tested: with a valid
  // address and a wrong password the alert must come from the API.
  const isValidationOnly = /valid email|invalid email/i.test(errText);
  step(
    'login-wrong-pw-error',
    errText.length > 0 && !isValidationOnly ? 'PASS' : 'FAIL',
    `alert: "${errText.slice(0, 80)}"`
  );

  // ---- 8. Register duplicate email -> visible error
  await page.goto('/auth/sign-up', { waitUntil: 'domcontentloaded' });
  await fillEmail(EMAIL);
  await page.locator('input[type=password]').first().fill(PASSWORD);
  await page.locator('input[type=password]').nth(1).fill(PASSWORD);
  // Submit by structure, not by label: the default locale is Vietnamese.
  await page.locator('form button[type=submit]').first().click();
  await page.waitForSelector('[role="alert"]', { timeout: 10000 });
  await page.waitForFunction(
    () => (document.querySelector('[role="alert"]')?.textContent ?? '').trim().length > 0,
    undefined,
    { timeout: 5000 }
  );
  const dupText = (await page.locator('[role="alert"]').first().innerText()).trim();
  step(
    'register-duplicate-email-error',
    dupText.length > 0 ? 'PASS' : 'FAIL',
    `alert: "${dupText.slice(0, 80)}"`
  );

  // ---- 9. Login with correct password -> dashboard
  await page.goto('/auth/sign-in', { waitUntil: 'domcontentloaded' });
  await fillEmail(EMAIL);
  await page.getByLabel(/password/i).fill(PASSWORD);
  await Promise.all([
    page.waitForURL(/\/dashboard\/overview/, { timeout: 20000 }),
    page
      .getByRole('button', { name: /^Sign in$/i })
      .first()
      .click()
  ]);
  await page.waitForLoadState('domcontentloaded');
  step(
    'login-success',
    new URL(page.url()).pathname === '/dashboard/overview' ? 'PASS' : 'FAIL',
    `at ${new URL(page.url()).pathname}`
  );
} catch (err) {
  step('unexpected', 'FAIL', String(err).slice(0, 300));
} finally {
  await browser.close();
}

const pass = results.filter((r) => r.status === 'PASS').length;
console.log(`\n===== RESULT: ${pass}/${results.length} passed =====`);
fs.writeFileSync(
  'e2e-auth-result.json',
  JSON.stringify({ when: new Date().toISOString(), pass, total: results.length, results }, null, 2)
);
// Without this the script reports success however many steps failed, and any
// doc that cites it as a QA gate is describing a run that cannot go red.
process.exitCode = results.some((r) => r.status === 'FAIL') ? 1 : 0;
