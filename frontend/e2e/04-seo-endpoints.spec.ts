import { expect, test } from '@playwright/test';

test('robots and sitemap endpoints are served', async ({ request }) => {
  const robots = await request.get('/robots.txt');
  expect(robots.status()).toBe(200);
  const robotsText = await robots.text();
  expect(robotsText).toContain('sitemap.xml');
  expect(robotsText).toContain('news-sitemap.xml');
  const sitemap = await request.get('/sitemap.xml');
  expect(sitemap.status()).toBe(200);
  expect(sitemap.headers()['content-type']).toContain('application/xml');
  const news = await request.get('/news-sitemap.xml');
  expect(news.status()).toBe(200);
  expect(news.headers()['content-type']).toContain('application/xml');
  expect(await news.text()).toContain('sitemap-news/0.9');
});
