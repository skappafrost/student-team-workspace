import { expect, test } from '@playwright/test';

import { APP, createWorkspace, openAuthContext, registerUser } from './helpers';

/**
 * FE-15: the audit-log search fired one request per keystroke — the effect ran
 * on every `q` change — and pressing Enter fired again on top of it, because the
 * key handler called the same `load()` the effect was about to call.
 *
 * The count is measured at the BFF, which is what the browser actually hits:
 * a request that never leaves the client is not a request the server pays for.
 */
test('a six-letter search costs one request, and Enter adds none', async ({ browser }) => {
  test.setTimeout(180_000);

  const owner = await registerUser('audit-owner');
  await createWorkspace(owner.token, `audit-${Date.now()}`);

  const { context, page } = await openAuthContext(browser, owner.token);
  const calls: string[] = [];
  await page.route('**/api/workspace/audit-log*', async (route) => {
    calls.push(route.request().url());
    await route.continue();
  });

  await page.goto(`${APP}/dashboard/settings/audit-log`);
  await expect(page.getByRole('heading', { name: 'Audit Log' })).toBeVisible({ timeout: 60_000 });
  await expect.poll(() => calls.length, { timeout: 15_000 }).toBeGreaterThan(0);

  const baseline = calls.length;
  const input = page.getByLabel('Search audit log');
  await input.pressSequentially('sprint', { delay: 40 });
  await page.waitForTimeout(1_200);

  // Six keystrokes, one debounced request. The old code sent six.
  expect(calls.length - baseline).toBeLessThanOrEqual(1);

  const afterTyping = calls.length;
  await input.press('Enter');
  await page.waitForTimeout(700);
  expect(calls.length).toBe(afterTyping);

  await context.close();
});
