import { expect, test } from '@playwright/test';

import { apiSend, createWorkspace, invite, openPage, registerUser } from './helpers';

/**
 * The invitation path that works with no SMTP: an admin copies a link, the
 * invitee opens it and clicks accept.
 *
 * Three things are asserted, in the order they can break: the create response is
 * the only one that carries the token (a listing must not hand out the
 * capability), the link lands on a page that accepts for the named account, and
 * the same link refuses a different account — which is the rule `#239` added and
 * this page must not undermine.
 */
test('an invite link joins the account it names, and only that one', async ({ browser }) => {
  test.setTimeout(180_000);

  const owner = await registerUser('inv-owner');
  const invitee = await registerUser('inv-guest');
  const stranger = await registerUser('inv-other');
  const workspaceId = await createWorkspace(owner.token, `inv-${Date.now()}`);

  const token = await invite(owner.token, workspaceId, invitee.email);
  expect(token, 'create must return the capability').toBeTruthy();

  // The listing is what a BFF cache and a browser see; it must not carry it.
  const listed = await apiSend('GET', `/workspaces/${workspaceId}/invites`, {
    token: owner.token
  });
  expect(listed.status).toBe(200);
  const rows = listed.json as Array<Record<string, unknown>>;
  expect(rows.length).toBe(1);
  expect(rows[0].token).toBeUndefined();

  // The named account accepts from the link.
  const guest = await openPage(browser, invitee.token, `/invites/accept?token=${token}`);
  await expect(guest.page.getByText(`Signed in as ${invitee.email}`)).toBeVisible();
  await guest.page.getByRole('button', { name: 'Accept invitation' }).click();
  await expect(guest.page.getByText('You joined the workspace')).toBeVisible({ timeout: 30_000 });

  const members = await apiSend('GET', `/workspaces/${workspaceId}/members`, {
    token: owner.token
  });
  const roster = members.json as Array<{ user?: { email?: string }; email?: string }>;
  const emails = roster.map((m) => m.user?.email ?? m.email ?? '');
  expect(emails).toContain(invitee.email);
  await guest.context.close();

  // A second, still-pending invitation is refused to a different account.
  const second = await invite(owner.token, workspaceId, `second-${Date.now()}@example.com`);
  const other = await openPage(browser, stranger.token, `/invites/accept?token=${second}`);
  await other.page.getByRole('button', { name: 'Accept invitation' }).click();
  await expect(
    other.page.getByText('This invitation was issued to a different email address')
  ).toBeVisible({ timeout: 30_000 });
  await other.context.close();
});

test('the settings page offers the link once, right after inviting', async ({ browser }) => {
  test.setTimeout(180_000);

  const owner = await registerUser('inv-ui');
  await createWorkspace(owner.token, `inv-ui-${Date.now()}`);

  const { context, page } = await openPage(browser, owner.token, '/dashboard/settings');
  await page.getByLabel('Email address').fill(`ui-${Date.now()}@example.com`);
  await page.getByRole('button', { name: 'Invite' }).click();

  await expect(page.getByText('Invitation ready for', { exact: false })).toBeVisible({
    timeout: 30_000
  });
  await expect(page.getByRole('button', { name: 'Copy invite link' })).toBeVisible();

  await context.close();
});
