import { expect, test } from '@playwright/test';

import {
  apiPost,
  apiSend,
  createWorkspace,
  inviteAndAccept,
  openPage,
  registerUser,
  userId
} from './helpers';

/**
 * FE-11, wired: the assignee picker read the admin-only member list, so a plain
 * member's dropdown was empty and the 403 behind it was swallowed twice — once
 * in the hook, once where the component destructured `members` and dropped
 * `error`. The roster now comes from `/workspaces/{id}/directory`, which any
 * member may read.
 *
 * The spec acts as the member on purpose: as the owner this passed even when the
 * bug was live.
 */
test('a plain member can assign a task to anyone in the directory', async ({ browser }) => {
  test.setTimeout(180_000);

  const owner = await registerUser('dir-owner');
  const member = await registerUser('dir-member');
  const workspaceId = await createWorkspace(owner.token, `dir-${Date.now()}`);
  await inviteAndAccept(owner.token, workspaceId, member.email, member.token);

  const project = await apiPost(
    `/workspaces/${workspaceId}/projects`,
    { name: `p-${Date.now()}`, description: 'x' },
    owner.token
  );
  expect(project.status).toBe(201);
  const projectId = project.json.id as string;

  const task = await apiPost(`/projects/${projectId}/tasks`, { title: 'Assign me' }, owner.token);
  expect(task.status).toBe(201);
  const taskId = task.json.id as string;

  const ownerId = await userId(owner.token);
  const ownerName = owner.email.split('@')[0];

  const { context, page } = await openPage(
    browser,
    member.token,
    `/dashboard/kanban?project=${projectId}`
  );
  await page.getByText('Assign me').first().click();

  const trigger = page.locator('#task-assignee');
  await expect(trigger).toBeVisible({ timeout: 30_000 });
  await trigger.click();

  // The owner is in the roster — the assertion that used to be an empty list.
  const option = page.getByRole('option', { name: ownerName });
  await expect(option).toBeVisible({ timeout: 15_000 });
  await option.click();

  // And the write the picker exists for actually sticks. There is no
  // `GET /tasks/{id}` (405) — the board's own path is the project's task list.
  await expect
    .poll(
      async () => {
        const res = await apiSend('GET', `/projects/${projectId}/tasks`, { token: member.token });
        const rows = (res.json as Array<{ id: string; assignee_id: string | null }> | null) ?? [];
        return rows.find((row) => row.id === taskId)?.assignee_id ?? null;
      },
      { timeout: 15_000 }
    )
    .toBe(ownerId);

  await context.close();
});
