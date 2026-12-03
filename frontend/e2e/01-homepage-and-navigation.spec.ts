import { expect, test } from '@playwright/test';

test('homepage, article navigation, categories, search, and static pages', async ({ page }) => {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const badAssets: string[] = [];
  page.on('console', msg => { if (msg.type() === 'error') consoleErrors.push(msg.text()); });
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('response', response => {
    if (response.request().resourceType() !== 'document' && response.status() >= 400) badAssets.push(`${response.status()} ${response.url()}`);
  });
  const response = await page.goto('/');
  expect(response?.status()).toBe(200);
  await expect(page.locator('body')).not.toContainText('Arus Balik');
  await page.getByRole('button', { name: /Buka berita/ }).first().click();
  await expect(page).toHaveURL(/\/\d{4}\/\d{2}\/\d{2}\/[^/]+$/);
  await page.goto('/category/wisata-kuliner/wisata-budaya');
  await expect(page.locator('main:visible')).toContainText(/berita|wisata/i);
  await page.goto('/search?q=Lampung');
  await expect(page.locator('main:visible')).toContainText(/Lampung/i);
  await page.goto('/search?q=xyznotfound99999');
  await expect(page.locator('main:visible')).toContainText(/tidak ditemukan|belum ada|hasil pencarian/i);
  for (const path of ['/about', '/pedoman-media', '/kontak', '/redaksi']) {
    const pageResponse = await page.goto(path);
    expect(pageResponse?.status(), path).toBe(200);
    await expect(page.locator('main:visible')).not.toBeEmpty();
  }
  expect(badAssets).toEqual([]);
  expect(consoleErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
});
