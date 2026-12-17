import { expect, test } from '@playwright/test';

import { createWorkspace, openPage, registerUser } from './helpers';

/**
 * The month grid has to be one table: weekday header and date cells share the
 * same seven-column measure.
 *
 * The regression this pins: `week: 'flex w-full'` and `day: 'flex h-full'`
 * turned the `<tr>` into a flex row inside a `width: 100%` table, so the body
 * cells collapsed to their content (measured 7 × 30 px) while the header row
 * alone kept the full width — the grid read as a header with a shrunken strip
 * of dates under it. Real table rows plus `table-fixed` + `w-full` on the cells
 * put both rows on the same column measure.
 *
 * Also pinned: the page header owns the one "New event" action. The view shell
 * used to render a second identical button inside the grid card.
 */
test('the month grid is one table with seven equal columns in header and body', async ({
  browser
}) => {
  test.setTimeout(180_000);

  const owner = await registerUser('cal-layout');
  await createWorkspace(owner.token, `cal-layout-${Date.now()}`);

  const { context, page } = await openPage(browser, owner.token, '/dashboard/calendar');

  const table = page.locator('table').first();
  await expect(table).toBeVisible({ timeout: 30_000 });

  const head = table.locator('thead tr > *');
  const body = table.locator('tbody tr:first-child > *');
  await expect(head).toHaveCount(7);
  await expect(body).toHaveCount(7);

  const tableBox = await table.boundingBox();
  expect(tableBox, 'the month table has a box').not.toBeNull();
  const column = (tableBox?.width ?? 0) / 7;

  const headBoxes = await Promise.all((await head.all()).map((cell) => cell.boundingBox()));
  const bodyBoxes = await Promise.all((await body.all()).map((cell) => cell.boundingBox()));

  for (let i = 0; i < 7; i += 1) {
    const header = headBoxes[i];
    const cell = bodyBoxes[i];
    expect(header, `header column ${i} has a box`).not.toBeNull();
    expect(cell, `body column ${i} has a box`).not.toBeNull();

    // Full column wide — not the content width a flex row collapsed it to.
    expect(
      Math.abs((header?.width ?? 0) - column),
      `header column ${i}: ${header?.width}px vs ${column}px`
    ).toBeLessThanOrEqual(1);
    expect(
      Math.abs((cell?.width ?? 0) - column),
      `body column ${i}: ${cell?.width}px vs ${column}px`
    ).toBeLessThanOrEqual(1);
    // And the date cell starts where its weekday header starts.
    expect(
      Math.abs((cell?.x ?? 0) - (header?.x ?? 0)),
      `body column ${i}: x ${cell?.x} vs header x ${header?.x}`
    ).toBeLessThanOrEqual(1);
  }

  await expect(page.getByRole('button', { name: 'New event' })).toHaveCount(1);

  await context.close();
});
