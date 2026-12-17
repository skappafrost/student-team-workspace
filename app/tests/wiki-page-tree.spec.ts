import { expect, test } from '@playwright/test';

import { apiPost, createWorkspace, openPage, registerUser } from './helpers';

/**
 * A nested page has to be reachable, and this is the spec that says so.
 *
 * `/workspaces/{id}/pages` answers a tree (`PageTreeItem.children`), while the
 * wiki sidebar renders a flat list keyed by `parent_id`. Reading the tree as
 * `WikiPageSummary[]` kept the roots and dropped everything nested inside them,
 * so a child page could not be seen or opened at all. `lib/flatten-pages.ts`
 * rebuilds the flat list and the sidebar renders it through `PageTreeList`.
 *
 * The child is what the test asserts on: its title must be in the sidebar and
 * clicking it must load its own content.
 */
test('a nested wiki page shows in the sidebar and opens', async ({ browser }) => {
  test.setTimeout(180_000);

  const owner = await registerUser('wiki');
  const workspaceId = await createWorkspace(owner.token, `wiki-${Date.now()}`);
  const stamp = Date.now();

  const parent = await apiPost(
    `/workspaces/${workspaceId}/pages`,
    { title: `Parent ${stamp}`, slug: `parent-${stamp}`, content: 'root-content' },
    owner.token
  );
  expect(parent.status).toBe(201);

  const child = await apiPost(
    `/workspaces/${workspaceId}/pages`,
    {
      title: `Child ${stamp}`,
      slug: `child-${stamp}`,
      content: `child-content-${stamp}`,
      parent_id: parent.json.id
    },
    owner.token
  );
  expect(child.status).toBe(201);

  const { context, page } = await openPage(browser, owner.token, '/dashboard/wiki');

  await page.getByText(`Parent ${stamp}`, { exact: false }).first().waitFor();
  // Scoped to the tree on purpose: the "Recent" list above it is a flat query
  // that would show the child anyway, and asserting on that would pass even with
  // the sidebar rendering roots only — which is exactly the bug.
  const tree = page.getByTestId('page-tree');
  const childRow = tree.getByText(`Child ${stamp}`, { exact: false }).first();
  await expect(childRow).toBeVisible();

  await childRow.click();
  await expect(page.getByText(`child-content-${stamp}`, { exact: false }).first()).toBeVisible({
    timeout: 30_000
  });

  await context.close();
});
