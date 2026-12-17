import { expect, test } from '@playwright/test';

import { apiPost, createWorkspace, openPage, registerUser } from './helpers';

/**
 * FE-18: a search hit must open the thing it named.
 *
 * kbar and AI search build these URLs (`?project=&task=`), and before this the
 * board accepted `?project=` only — so a task hit landed on the board, dropped
 * the task id, and left the reader to find the card again.
 */
test('?project=&task= opens the board with that task already selected', async ({ browser }) => {
  test.setTimeout(180_000);

  const owner = await registerUser('kanban-deep');
  const workspaceId = await createWorkspace(owner.token, `kd-${Date.now()}`);

  const project = await apiPost(
    `/workspaces/${workspaceId}/projects`,
    { name: `p-${Date.now()}`, description: 'x' },
    owner.token
  );
  expect(project.status).toBe(201);
  const projectId = project.json.id as string;

  const task = await apiPost(
    `/projects/${projectId}/tasks`,
    { title: 'Deep linked task', status: 'todo' },
    owner.token
  );
  expect(task.status).toBe(201);
  const taskId = task.json.id as string;

  const { context, page } = await openPage(
    browser,
    owner.token,
    `/dashboard/kanban?project=${projectId}&task=${taskId}`
  );

  // The detail sheet's title, not the card in the column.
  await expect(page.getByRole('heading', { name: 'Deep linked task' })).toBeVisible({
    timeout: 30_000
  });

  await context.close();
});

/**
 * The other half of FE-18: the palette itself. Every AI-search row ran
 * `onSelect={() => {}}`, so the hit was listed and the click was ignored.
 */
test('clicking an AI-search result opens the task it found', async ({ browser }) => {
  test.setTimeout(180_000);

  const owner = await registerUser('ai-search');
  const workspaceId = await createWorkspace(owner.token, `as-${Date.now()}`);
  const project = await apiPost(
    `/workspaces/${workspaceId}/projects`,
    { name: `p-${Date.now()}`, description: 'x' },
    owner.token
  );
  const projectId = project.json.id as string;
  const task = await apiPost(
    `/projects/${projectId}/tasks`,
    { title: 'Findable task', status: 'todo' },
    owner.token
  );
  expect(task.status).toBe(201);

  const { context, page } = await openPage(
    browser,
    owner.token,
    `/dashboard/kanban?project=${projectId}`
  );

  await page
    .getByRole('button', { name: /AI Search/ })
    .first()
    .click();
  await page.getByPlaceholder('Search tasks, pages, messages...').fill('Findable');
  // The board card behind the dialog carries the same text, so target the row.
  await page.getByRole('option', { name: /Findable task/ }).click();

  await expect(page).toHaveURL(new RegExp(`task=${task.json.id}`), { timeout: 30_000 });
  await expect(page.getByRole('heading', { name: 'Findable task' })).toBeVisible({
    timeout: 30_000
  });

  await context.close();
});
