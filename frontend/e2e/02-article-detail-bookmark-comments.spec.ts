import { expect, test, type APIRequestContext } from '@playwright/test';

const adminBaseUrl = process.env.ADMIN_BASE_URL || 'http://127.0.0.1:8000';

async function resolveArticlePaths(request: APIRequestContext) {
  const res = await request.get(`${adminBaseUrl}/api/v1/articles?per_page=30`);
  expect(res.ok()).toBeTruthy();
  const body = (await res.json()) as {
    data: Array<{ url: string; title: string; type: string; live_status?: string | null }>;
  };
  const standardArticle = body.data.find((a) => a.type === 'standard') ?? body.data[0];
  const liveArticle =
    body.data.find((a) => a.type === 'live_report' && a.live_status === 'live') ??
    body.data.find((a) => a.type === 'live_report');

  expect(standardArticle?.url).toBeTruthy();
  expect(liveArticle?.url).toBeTruthy();

  return {
    standardPath: standardArticle.url.replace(/\/$/, ''),
    standardTitle: standardArticle.title,
    livePath: liveArticle!.url.replace(/\/$/, ''),
  };
}

test('standard and live article details expose SEO and live updates', async ({ page, request }) => {
  const { standardPath, livePath } = await resolveArticlePaths(request);

  const view = page.waitForResponse(
    (r) => /\/api\/articles\/[^/]+\/view$/.test(new URL(r.url()).pathname) && r.request().method() === 'POST',
  );
  await page.goto(standardPath);
  expect((await view).status()).toBe(202);
  const jsonLd = await page.locator('script[type="application/ld+json"]').allTextContents();
  expect(jsonLd.join('\n')).toContain('"@type":"NewsArticle"');

  await page.goto(livePath);
  await expect(page.locator('main:visible').getByText('Live', { exact: true }).first()).toBeVisible();
  await expect(page.locator('main:visible')).toContainText(/\d{1,2}:\d{2}|evakuasi/i);
  const liveLd = await page.locator('script[type="application/ld+json"]').allTextContents();
  expect(liveLd.join('\n')).toContain('"@type":"NewsArticle"');
});

test('bookmark state syncs between article and homepage drawer', async ({ page, request }) => {
  const { standardPath, standardTitle } = await resolveArticlePaths(request);

  await page.goto(standardPath);
  await page.evaluate(() => localStorage.removeItem('lgn_bookmarks'));
  await page.reload();
  await page.getByRole('button', { name: 'Simpan berita' }).click();
  await expect(page.getByRole('button', { name: 'Hapus dari berita tersimpan' })).toBeVisible();

  await page.goto('/');
  await expect(page.getByText('Tersimpan', { exact: true }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Berita Tersimpan' }).first().click();
  await expect(page.getByText(standardTitle.slice(0, 20), { exact: false }).locator('visible=true').first()).toBeVisible();
});

test('comment submission is acknowledged for moderation and missing article is handled', async ({ page, request }) => {
  const { standardPath } = await resolveArticlePaths(request);

  await page.goto(standardPath);
  const post = page.waitForResponse(
    (r) => /\/api\/articles\/[^/]+\/comments$/.test(new URL(r.url()).pathname) && r.request().method() === 'POST',
  );
  await page.getByLabel(/Nama/).fill('Pembaca E2E');
  await page.getByLabel(/Email/).fill('e2e@example.com');
  await page.getByLabel(/Komentar/).fill(`Komentar pengujian ${Date.now()}`);
  await page.getByRole('button', { name: /Kirim Komentar/i }).click();
  expect((await post).status()).toBe(201);
  await expect(page.getByText(/menunggu moderasi/i)).toBeVisible();

  await page.goto('/2026/11/27/artikel-tidak-ada-e2e');
  await expect(page.getByText('Artikel Tidak Ditemukan')).toBeVisible();
});
