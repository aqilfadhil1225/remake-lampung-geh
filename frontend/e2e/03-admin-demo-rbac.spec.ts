import { expect, test } from '@playwright/test';

const adminBase = process.env.ADMIN_BASE_URL || 'http://127.0.0.1:8000';

for (const role of ['admin', 'editor', 'reporter']) {
  test(`${role} has the expected Filament permissions`, async ({ page }) => {
    const password = process.env.DEV_SAMPLE_PASSWORD;
    if (!password) throw new Error('Set DEV_SAMPLE_PASSWORD to the value used by the test seeder.');

    await page.goto(`${adminBase}/admin/login`);
    await expect(page.locator('.demo-login-button')).toHaveCount(0);
    await page.locator('#form input[type="email"]').fill(`${role}@lampunggehnews.local`);
    await page.locator('#form input[type="password"]').fill(password);
    await page.locator('#form button[type="submit"]').click();
    await expect(page).toHaveURL(/\/admin\/?$/);
    await expect(page.getByText('Lampung Geh CMS').first()).toBeVisible();

    const expectedStatus = role === 'admin' ? 200 : 403;
    for (const resource of ['menu-items', 'users']) {
      expect((await page.goto(`${adminBase}/admin/${resource}`))?.status()).toBe(expectedStatus);
    }
  });
}
