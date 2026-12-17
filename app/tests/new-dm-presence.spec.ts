import { expect, test } from '@playwright/test';

import { createWorkspace, inviteAndAccept, openPage, registerUser } from './helpers';

/**
 * S6 presence debt, wired: the New-DM dialog now lists people (from the member-
 * readable directory, not the admin-only member endpoint) with a presence dot,
 * ordered online-first, and the chat header carries an "N online" count.
 *
 * The dot is asserted by `data-status`, the attribute PresenceDot already sets —
 * the colour itself is gated by `presence-dot.spec.ts` across 11 themes × 2 modes.
 */
test('the New DM dialog shows who is online, and the header counts them', async ({ browser }) => {
  test.setTimeout(180_000);

  const owner = await registerUser('presence-dm-owner');
  const peer = await registerUser('presence-dm-peer');
  const workspaceId = await createWorkspace(owner.token, `pd-${Date.now()}`);
  await inviteAndAccept(owner.token, workspaceId, peer.email, peer.token);

  const peerName = peer.email.split('@')[0];

  // The peer's tab must exist first: presence rows follow a live socket.
  const peerTab = await openPage(browser, peer.token, '/dashboard/chat');
  await expect(peerTab.page.getByLabel('Members online now')).toBeVisible({ timeout: 60_000 });

  const { context, page } = await openPage(browser, owner.token, '/dashboard/chat');
  const badge = page.getByLabel('Members online now');
  await expect(badge).toBeVisible({ timeout: 60_000 });
  // Two members, two live sockets; the exact number is the point of the badge.
  await expect
    .poll(async () => (await badge.innerText()).trim(), { timeout: 30_000 })
    .toBe('2 online');

  await page.getByRole('button', { name: 'New direct message' }).click();
  const row = page.getByRole('listitem').filter({ hasText: peerName });
  await expect(row).toBeVisible({ timeout: 30_000 });
  await expect(row.locator('[data-status="online"]')).toHaveCount(1);

  await context.close();
  await peerTab.context.close();
});
