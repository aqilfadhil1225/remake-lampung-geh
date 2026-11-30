import type { StaticPage } from "@/lib/api/endpoints";
import { sanitizeArticleHtml } from "@/lib/security/sanitize-html";
import { formatFullWib } from "@/lib/adapters/home";

export type StaticPageView = {
  id: string;
  title: string;
  slug: string;
  contentHtml: string;
  updatedAt: string;
};

export function adaptStaticPage(page: StaticPage): StaticPageView {
  return {
    id: String(page.id),
    title: page.title,
    slug: page.slug,
    contentHtml: sanitizeArticleHtml(page.content),
    updatedAt: formatFullWib(page.updated_at),
  };
}
