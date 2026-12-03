import { expect, test } from '@playwright/test';

const adminBase = process.env.ADMIN_BASE_URL || 'http://127.0.0.1:8000';

test('demo users have the expected Filament permissions', async ({ page }) => {
  await page.goto(`${adminBase}/admin/login`);
  for (const role of ['admin', 'editor', 'reporter']) {
    await expect(page.locator(`.demo-login-button[data-role="${role}"]`)).toBeVisible();
  }
  await page.locator('.demo-login-button[data-role="admin"]').click();
  await expect(page).toHaveURL(/\/admin\/?$/);
  await expect(page.getByText('Lampung Geh CMS')).toBeVisible();
  expect((await page.goto(`${adminBase}/admin/menu-items`))?.status()).toBe(200);
  expect((await page.goto(`${adminBase}/admin/users`))?.status()).toBe(200);
  await page.goto(`${adminBase}/admin`);
  for (const role of ['editor', 'reporter']) {
    const switcher = page.locator(`.demo-switch-button[data-role="${role}"]`);
    if (await switcher.count()) await switcher.click();
    else {
      await page.goto(`${adminBase}/admin/login`);
      await page.locator(`.demo-login-button[data-role="${role}"]`).click();
    }
    expect((await page.goto(`${adminBase}/admin/menu-items`))?.status()).toBe(403);
    expect((await page.goto(`${adminBase}/admin/users`))?.status()).toBe(403);
    await page.goto(`${adminBase}/admin`);
  }
});
