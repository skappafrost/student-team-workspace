import { expect, test } from '@playwright/test';

import { apiPost, createWorkspace, openPage, registerUser } from './helpers';

/**
 * The same boundary FE-17 fixed in the calendar, on the surface people look at
 * most: every message in the chat bubble carries a time, and it used to be read
 * with `new Date(iso)` — which treats the API's naive UTC as local and moves the
 * clock by the client's offset (7 hours in Vietnam).
 *
 * The assertion is a wall-clock comparison computed at runtime, so it is honest
 * in any zone: it fails where the bug is observable and stays quiet in UTC.
 */
const label = (d: Date): string =>
  d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

test('a message just sent carries the local clock, not the UTC one', async ({ browser }) => {
  test.setTimeout(180_000);

  const user = await registerUser('tz-chat');
  const workspaceId = await createWorkspace(user.token, `tzc-${Date.now()}`);
  const channel = await apiPost(
    `/workspaces/${workspaceId}/channels`,
    { name: `clock-${Date.now()}`, type: 'general' },
    user.token
  );
  expect(channel.status).toBe(201);

  // Sent through the API, not the composer: an optimistic row carries
  // `new Date().toISOString()` (with a `Z`) and would prove nothing about how a
  // server timestamp is parsed. This message exists only as the API's
  // `created_at` — naive UTC, no offset.
  const sent = await apiPost(
    `/channels/${channel.json.id}/messages`,
    { content: 'clock probe' },
    user.token
  );
  expect(sent.status).toBe(201);

  const { context, page } = await openPage(browser, user.token, '/dashboard/chat');
  // Nothing selects a channel on arrival, and the message list only exists once
  // one is selected (chat-page renders it inside the channel branch).
  const row = page.getByText(channel.json.name as string, { exact: false }).first();
  await row.waitFor();
  await row.click();

  await expect(page.getByText('clock probe').first()).toBeVisible({ timeout: 30_000 });

  const group = page.getByRole('group', { name: /^Message from/ }).first();
  await expect(group).toBeVisible({ timeout: 30_000 });

  // Read the label the app actually rendered and compare instants, not strings:
  // Chromium's ICU puts U+202F before AM/PM while Node's may put U+0020, so an
  // exact-string assertion here fails for a reason that has nothing to do with
  // the bug (observed: the page showed 11:09 PM and the match count was 0).
  const rendered = ((await group.innerText()).match(/\d{1,2}:\d{2}\s*[AP]M/) ?? [''])[0];
  const now = new Date();
  const allowed = [label(now), label(new Date(now.getTime() + 60_000))].map((s) =>
    s.replace(/\s/g, ' ')
  );
  expect(allowed, `the bubble rendered ${JSON.stringify(rendered)}`).toContain(
    rendered.replace(/\s/g, ' ')
  );

  await context.close();
});
