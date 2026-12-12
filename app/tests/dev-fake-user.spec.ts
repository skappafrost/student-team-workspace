import { expect, test } from '@playwright/test';

import { APP } from './helpers';

/**
 * FE-24: the dashboard used to invent `dev_1` whenever `getCurrentUser()`
 * returned null in development — which is also what a **revoked** session looks
 * like. The app then showed a signed-in shell backed by an id that exists in no
 * database: your own messages were attributed to it, and no presence row could
 * ever match it.
 *
 * The bypass is opt-in now (`STW_DEV_FAKE_USER=1`), so a cookie the backend
 * rejects has to end at sign-in — the same place a production user lands.
 */
test('a cookie the backend rejects ends at sign-in, not at a fake user', async ({ browser }) => {
  test.setTimeout(180_000);

  const context = await browser.newContext();
  await context.addCookies([
    {
      name: 'session_token',
      value: 'not-a-real-session',
      domain: new URL(APP).hostname,
      path: '/',
      httpOnly: true,
      sameSite: 'Lax'
    }
  ]);
  const page = await context.newPage();

  await page.goto(`${APP}/dashboard/overview`);

  await expect(page).toHaveURL(/\/auth\/sign-in\?expired=1/, { timeout: 60_000 });
  // And nothing in the shell claims to be signed in.
  await expect(page.getByText('Dev User')).toHaveCount(0);

  await context.close();
});
