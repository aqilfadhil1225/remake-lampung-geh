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

test('detail images, /api/media proxy, and views_count increment work end-to-end', async ({ page, request }) => {
  const { standardPath } = await resolveArticlePaths(request);

  const beforeRes = await request.get(`${adminBaseUrl}/api/v1/articles${standardPath}`);
  expect(beforeRes.ok()).toBeTruthy();
  const beforeBody = (await beforeRes.json()) as { data: { views_count: number } };
  const initialViews = beforeBody.data.views_count;

  const viewPromise = page.waitForResponse(
    (r) => /\/api\/articles\/[^/]+\/view$/.test(new URL(r.url()).pathname) && r.request().method() === 'POST',
  );
  await page.goto(standardPath);
  expect((await viewPromise).status()).toBe(202);

  const detailHtml = await page.content();
  expect(detailHtml).not.toContain('http://127.0.0.1:8000/storage/');

  const brokenDetailImages = await page.evaluate(() => {
    const imgs = Array.from(document.querySelectorAll('img'));
    return imgs
      .filter((img) => {
        const style = window.getComputedStyle(img);
        return style.display !== 'none' && style.visibility !== 'hidden' && img.offsetParent !== null;
      })
      .filter((img) => !img.complete || img.naturalWidth <= 0)
      .map((img) => img.getAttribute('src') || img.alt);
  });
  expect(brokenDetailImages).toEqual([]);

  const mediaSrc = await page.evaluate(() => {
    const img = document.querySelector('img[src^="/api/media/"]');
    return img?.getAttribute('src') ?? null;
  });

  if (mediaSrc) {
    const mediaRes = await request.get(mediaSrc);
    expect(mediaRes.status()).toBe(200);
    expect(mediaRes.headers()['content-type']).toMatch(/^image\//);
    expect(mediaRes.headers()['x-content-type-options']).toBe('nosniff');
  }

  const traversalRes = await request.get('/api/media/..%2F..%2F.env');
  expect([400, 404]).toContain(traversalRes.status());

  await expect
    .poll(
      async () => {
        const afterRes = await request.get(`${adminBaseUrl}/api/v1/articles${standardPath}`);
        if (!afterRes.ok()) return -1;
        const afterBody = (await afterRes.json()) as { data: { views_count: number } };
        return afterBody.data.views_count;
      },
      { timeout: 15000, intervals: [500, 1000, 1500] },
    )
    .toBeGreaterThanOrEqual(initialViews + 1);
});
