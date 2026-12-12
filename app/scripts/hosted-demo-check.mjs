// Smoke check against the hosted production build: can the demo owner log in and
// see the seeded workspace? Run: node hosted-demo-check.mjs   (needs :3000 + :8000)
import { chromium } from 'playwright';

const APP = 'http://localhost:3000';
const EMAIL = 'demo-owner@example.com';
const PASSWORD = 'demo-password-123';

const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext({ baseURL: APP });
const page = await ctx.newPage();
page.setDefaultTimeout(45000);
const out = [];
const step = (name, ok, detail) => {
  out.push(ok);
  console.log(`[${ok ? 'PASS' : 'FAIL'}] ${name} — ${detail}`);
};

try {
  await page.goto('/auth/sign-in', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#email', { state: 'visible' });
  await page.waitForFunction(() => {
    const form = document.querySelector('form');
    return !!form && Object.keys(form).some((k) => k.startsWith('__reactProps$'));
  });
  await page.fill('#email', EMAIL);
  await page.locator('input[type=password]').first().fill(PASSWORD);
  await page.locator('form button[type=submit]').first().click();
  await page.waitForURL(/\/(dashboard|onboarding)/, { timeout: 30000 });
  step('demo-login', true, `at ${new URL(page.url()).pathname}`);

  // The seeded workspace has two projects; the projects page lists them.
  await page.goto('/dashboard/projects', { waitUntil: 'domcontentloaded' });
  // Wait for the list rather than reading innerText once: the page fetches, and a
  // single read races the response.
  const project = page.getByText(/Demo (Website|Mobile App)/).first();
  let hasDemo = false;
  try {
    await project.waitFor({ timeout: 20000 });
    hasDemo = true;
  } catch {
    hasDemo = false;
  }
  step(
    'seeded-projects-visible',
    hasDemo,
    hasDemo ? 'found the seeded projects' : 'seeded projects never appeared'
  );

  await page.goto('/dashboard/overview', { waitUntil: 'domcontentloaded' });
  const shell = await page.locator('[aria-label="Account menu"]').count();
  step('shell-renders', shell > 0, `account menu present: ${shell > 0}`);
} catch (err) {
  step('unexpected', false, String(err).slice(0, 200));
} finally {
  await browser.close();
}
const passed = out.filter(Boolean).length;
console.log(`\n===== RESULT: ${passed}/${out.length} passed =====`);
process.exit(passed === out.length ? 0 : 1);
