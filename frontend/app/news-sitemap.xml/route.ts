import { getNewsSitemap, type NewsSitemapItem } from "@/lib/api/endpoints";

const XML_CONTENT_TYPE = "application/xml; charset=utf-8";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function renderUrlset(items: NewsSitemapItem[]): string {
  const urls = items
    .map(
      (item) => `  <url>
    <loc>${escapeXml(item.loc)}</loc>
    <news:news>
      <news:publication>
        <news:name>Lampung Geh</news:name>
        <news:language>id</news:language>
      </news:publication>
      <news:publication_date>${escapeXml(item.published_at)}</news:publication_date>
      <news:title>${escapeXml(item.title)}</news:title>
    </news:news>
  </url>`,
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${urls}
</urlset>`;
}

export async function GET() {
  let items: NewsSitemapItem[] = [];
  try {
    items = await getNewsSitemap();
  } catch (error) {
    console.warn(
      "LampungGeh news sitemap: backend fetch failed; returning empty urlset.",
      error instanceof Error ? error.message : error,
    );
  }

  return new Response(renderUrlset(items), {
    headers: { "Content-Type": XML_CONTENT_TYPE },
  });
}
