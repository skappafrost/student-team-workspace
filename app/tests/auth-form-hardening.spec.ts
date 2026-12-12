import { expect, test } from '@playwright/test';

import { APP } from './helpers';

/**
 * The release auth check found this: clicking Sign in/Sign up before hydration
 * submits the form natively. With the default GET that put the credentials in
 * the address bar — `/auth/sign-up?email=…&password=…` — which reaches history,
 * the `Referer` of any outbound click and every proxy log.
 *
 * `method='post'` keeps that pre-hydration submit in the body. React's onSubmit
 * still prevents the submit once it is attached, so the normal path is unchanged.
 */
for (const path of ['/auth/sign-in', '/auth/sign-up']) {
  test(`${path} declares POST, so credentials never reach the URL`, async ({ page }) => {
    await page.goto(`${APP}${path}`);

    const form = page.locator('form').first();
    await expect(form).toBeVisible({ timeout: 60_000 });
    expect((await form.getAttribute('method'))?.toLowerCase()).toBe('post');

    // And the fields really are inside that form — a regression that moved them
    // out would satisfy the attribute check while changing nothing.
    await expect(form.locator('input[type=password]').first()).toHaveCount(1);
    await expect(form.locator('button[type=submit]').first()).toHaveCount(1);
  });
}
