import { expect, test } from '@playwright/test';

import { apiPost, apiSend, createWorkspace, openPage, registerUser } from './helpers';

/**
 * FE-18 and FE-19, where they are visible.
 *
 * `?page=<id>` is what kbar and AI search now hand out instead of the wiki
 * landing page. And the history sheet must not keep a preview (or a version
 * number, which is what "Restore" sends) when the viewer moves to another page —
 * restoring `v1` of page A onto page B was the damage.
 */
test('?page= opens the page it names', async ({ browser }) => {
  test.setTimeout(180_000);

  const user = await registerUser('wiki-deep');
  const workspaceId = await createWorkspace(user.token, `wiki-${Date.now()}`);
  // Created last and alphabetically last: no default ordering picks it, so this
  // only passes if the URL parameter is honoured. An earlier version linked to
  // the first page and passed with the feature stashed.
  await apiPost(
    `/workspaces/${workspaceId}/pages`,
    { title: 'Beta notes', slug: `beta-${Date.now()}`, content: 'beta-content' },
    user.token
  );
  await apiPost(
    `/workspaces/${workspaceId}/pages`,
    { title: 'Alpha guide', slug: `alpha-${Date.now()}`, content: 'alpha-content' },
    user.token
  );
  const zulu = await apiPost(
    `/workspaces/${workspaceId}/pages`,
    { title: 'Zulu notes', slug: `zulu-${Date.now()}`, content: 'zulu-content' },
    user.token
  );
  expect(zulu.status).toBe(201);

  const { context, page } = await openPage(
    browser,
    user.token,
    `/dashboard/wiki?page=${zulu.json.id}`
  );

  await expect(page.getByText('zulu-content')).toBeVisible({ timeout: 30_000 });

  await context.close();
});

test('switching pages drops the old history preview', async ({ browser }) => {
  test.setTimeout(180_000);

  const user = await registerUser('wiki-history');
  const workspaceId = await createWorkspace(user.token, `wh-${Date.now()}`);

  const alpha = await apiPost(
    `/workspaces/${workspaceId}/pages`,
    { title: 'Alpha guide', slug: `alpha-${Date.now()}`, content: 'alpha-content-v1' },
    user.token
  );
  // An update snapshots the previous state, so page A now has a v1 to preview.
  await apiSend('PATCH', `/workspaces/${workspaceId}/pages/${alpha.json.id}`, {
    token: user.token,
    body: { content: 'alpha-content-v2' }
  });
  const beta = await apiPost(
    `/workspaces/${workspaceId}/pages`,
    { title: 'Beta notes', slug: `beta-${Date.now()}`, content: 'beta-content-v1' },
    user.token
  );
  expect(beta.status).toBe(201);
  // B needs a version of its own, or the sheet renders "No history yet." and the
  // stale preview can never appear — a test that passes with the bug.
  await apiSend('PATCH', `/workspaces/${workspaceId}/pages/${beta.json.id}`, {
    token: user.token,
    body: { content: 'beta-content-v2' }
  });

  const { context, page } = await openPage(
    browser,
    user.token,
    `/dashboard/wiki?page=${alpha.json.id}`
  );
  await expect(page.getByText('alpha-content-v2')).toBeVisible({ timeout: 30_000 });

  await page.getByRole('button', { name: 'History' }).click();
  await expect(page.getByText('Version history')).toBeVisible({ timeout: 15_000 });
  await page.getByRole('button', { name: /^v1/ }).click();
  await expect(page.getByText('alpha-content-v1')).toBeVisible({ timeout: 15_000 });

  await page.keyboard.press('Escape');
  await expect(page.getByText('Version history')).toHaveCount(0);

  // Same viewer, different page.
  await page.getByRole('button', { name: 'Beta notes' }).first().click();
  await expect(page.getByText('beta-content-v2')).toBeVisible({ timeout: 15_000 });

  await page.getByRole('button', { name: 'History' }).click();
  await expect(page.getByText('Version history')).toBeVisible({ timeout: 15_000 });
  // A's preview must not survive the switch: it is the state that used to travel
  // with the sheet, and "Restore v1" with it. The reset state is the assertion —
  // a bare "alpha is gone" passes as soon as the sheet fails to open at all.
  await expect(page.getByText('Select a version to preview it.')).toBeVisible({
    timeout: 15_000
  });
  await expect(page.getByText('alpha-content-v1')).toHaveCount(0);

  await context.close();
});
