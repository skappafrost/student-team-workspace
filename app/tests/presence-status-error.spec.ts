import { expect, test } from '@playwright/test';

import { APP, createWorkspace, openAuthContext, registerUser } from './helpers';

/**
 * FE-14: choosing a presence status closed the menu and did nothing else. When
 * the write failed — a 403 for a guest, a dead backend, a 500 — the only signal
 * was a dot that never changed, which is indistinguishable from a status the
 * reader was not entitled to see.
 *
 * The failure is forced at the BFF (`POST /api/presence/me`), because that is
 * the boundary the browser and the backend actually disagree at.
 */
test('a refused status change says so instead of silently doing nothing', async ({ browser }) => {
  test.setTimeout(180_000);

  const user = await registerUser('presence-err');
  await createWorkspace(user.token, `pe-${Date.now()}`);

  const { context, page } = await openAuthContext(browser, user.token);
  await page.route('**/api/presence/me', async (route) =>
    route.fulfill({
      status: 500,
      contentType: 'application/json',
      body: JSON.stringify({ error: 'boom' })
    })
  );

  await page.goto(`${APP}/dashboard/overview`);
  await page.getByRole('button', { name: 'Account menu' }).click();
  const option = page.locator('[data-presence-option="away"]');
  await expect(option).toBeVisible({ timeout: 30_000 });
  await option.click();

  await expect(page.getByText(/Could not update your status/)).toBeVisible({ timeout: 15_000 });

  await context.close();
});
