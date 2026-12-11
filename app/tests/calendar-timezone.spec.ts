import { expect, test } from '@playwright/test';
import { format } from 'date-fns';

import { apiSend, createWorkspace, openPage, registerUser } from './helpers';

/**
 * FE-17, wired: the API stores naive UTC (no `Z`), the calendar used to read it
 * as local time and wrote local wall clock as though it were UTC.
 *
 * The unit tests in `tests-unit/naive-utc.test.ts` pin the parsing semantics in
 * any zone; these two check the wiring on a real page, in whatever zone the
 * runner has. Everything zone-dependent is computed at runtime from the same
 * instant the app is given — hard-coding "10:00 AM" would pass in Asia/Ho_Chi_Minh
 * and fail in CI's UTC for the wrong reason.
 */
test('an event stored in naive UTC lands on its local day, at its local time', async ({
  browser
}) => {
  test.setTimeout(180_000);

  const owner = await registerUser('tz-owner');
  const workspaceId = await createWorkspace(owner.token, `tz-${Date.now()}`);

  // 20:00 UTC on the 15th is the 16th in any zone east of UTC+4 — the old code
  // put this event on the 15th there, the fix puts it on the local day.
  const now = new Date();
  const naive = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}-15T20:00:00`;
  const instant = new Date(`${naive}Z`);

  const created = await apiSend('POST', `/workspaces/${workspaceId}/events`, {
    token: owner.token,
    body: { title: 'TZ probe', start_at: naive, end_at: null, event_type: 'meeting' }
  });
  expect(created.status).toBe(201);

  const { context, page } = await openPage(browser, owner.token, '/dashboard/calendar');
  await expect(page.getByText('TZ probe').first()).toBeVisible({ timeout: 30_000 });

  // Which day cell did it land in?
  const cell = page.getByText('TZ probe').first().locator('xpath=ancestor::button[1]');
  await expect(cell.locator('span').first()).toHaveText(String(instant.getDate()));

  // And the card spells the time in local terms, not UTC ones.
  await cell.click();
  await expect(page.getByText(format(instant, 'h:mm a')).first()).toBeVisible({
    timeout: 30_000
  });

  await context.close();
});

test('the create dialog writes wall clock as naive UTC, not as itself', async ({ browser }) => {
  test.setTimeout(180_000);

  const owner = await registerUser('tz-writer');
  const workspaceId = await createWorkspace(owner.token, `tz-w-${Date.now()}`);

  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  // Current local month, so the chip lands in the month the page is showing.
  const wallClock = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-15T16:00`;
  // What the API must receive: the same instant, spelled without an offset.
  const expectedStart = new Date(wallClock).toISOString().slice(0, 19);
  const rangeStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 19);
  const rangeEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1).toISOString().slice(0, 19);

  const { context, page } = await openPage(browser, owner.token, '/dashboard/calendar');
  await page.getByRole('button', { name: 'New event' }).first().click();
  await page.getByLabel('Title').fill('Wall clock probe');
  await page.getByLabel('Start').fill(wallClock);
  await page.getByRole('button', { name: 'Create' }).click();

  await expect(page.getByText('Wall clock probe').first()).toBeVisible({ timeout: 30_000 });

  const listed = await apiSend(
    'GET',
    `/workspaces/${workspaceId}/events?start=${rangeStart}&end=${rangeEnd}`,
    { token: owner.token }
  );
  expect(listed.status).toBe(200);
  const rows = listed.json as Array<{ title: string; start_at: string }>;
  const row = rows.find((e) => e.title === 'Wall clock probe');
  expect(row, 'the created event must be listed back').toBeTruthy();
  expect(row?.start_at).toBe(expectedStart);

  await context.close();
});
