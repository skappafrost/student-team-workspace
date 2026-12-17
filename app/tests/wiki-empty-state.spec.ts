import { expect, test } from '@playwright/test';

import { apiSend, createWorkspace, openPage, registerUser } from './helpers';

/**
 * The wiki's empty states, and the way out of the sidebar one.
 *
 * Pinned regressions:
 * - the viewer's "Select a page" card was centred with `flex-col items-center`,
 *   which shrank its `CardHeader` to min-content — measured 32 px wide by 192 px
 *   tall, one word per line. It now uses the repo's `Empty` block, whose header
 *   carries a readable `max-w-sm` measure;
 * - the sidebar's empty state was the dead sentence "No pages found." with no
 *   way to create the first page;
 * - `createPage` unwrapped `{ page }` from a response that is the page itself
 *   (`PageOut`), so "New page" toasted
 *   `Cannot read properties of undefined (reading 'id')` even though the
 *   backend answered 201 and wrote the row.
 */
test('an empty wiki shows readable empty states and New page creates the first page', async ({
  browser
}) => {
  test.setTimeout(180_000);

  const owner = await registerUser('wiki-empty');
  const workspaceId = await createWorkspace(owner.token, `wiki-empty-${Date.now()}`);

  const { context, page } = await openPage(browser, owner.token, '/dashboard/wiki');

  // Viewer empty state: present, and its description is not collapsed to one
  // word per line.
  await expect(page.getByText('Select a page', { exact: true })).toBeVisible({
    timeout: 30_000
  });
  const description = page.getByText('Pick a page from the list on the left');
  await expect(description).toBeVisible();
  const box = await description.boundingBox();
  expect(box, 'viewer empty-state description has a box').not.toBeNull();
  expect(box?.width ?? 0).toBeGreaterThan(200);

  // Sidebar empty state with its primary action. Generous timeout: in
  // `dev:webpack` the first `/api/pages` request also compiles that route, so
  // the sidebar's skeleton can outlast the default 5 s expect window.
  await expect(page.getByText('No pages yet')).toBeVisible({ timeout: 30_000 });
  const create = page.getByRole('button', { name: 'New page' }).last();
  await expect(create).toBeVisible();

  await create.click();

  // The created page is selected and rendered — not just toasted.
  await expect(page.getByText('Created “Untitled page”')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText('Slug: untitled-page')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('page-tree').getByText('Untitled page')).toBeVisible({
    timeout: 30_000
  });

  // And the backend really has the row.
  const listed = await apiSend('GET', `/workspaces/${workspaceId}/pages`, { token: owner.token });
  expect(listed.status).toBe(200);
  expect(listed.json).toHaveLength(1);
  expect(listed.json[0].title).toBe('Untitled page');

  await context.close();
});
