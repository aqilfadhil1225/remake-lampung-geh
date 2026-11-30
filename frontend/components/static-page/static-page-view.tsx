import type { StaticPageView } from "@/lib/adapters/static-page";
import { SiteShell } from "@/components/site-shell/site-shell";

export function StaticPageView({ page }: { page: StaticPageView }) {
  return (
    <SiteShell>
      <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
        <h1 className="font-serif text-3xl font-extrabold leading-tight text-heading sm:text-4xl">
          {page.title}
        </h1>
        {page.updatedAt && (
          <p className="mt-3 text-sm text-muted">
            Terakhir diperbarui: {page.updatedAt}
          </p>
        )}
        <article
          className="article-prose mt-8"
          dangerouslySetInnerHTML={{ __html: page.contentHtml }}
        />
      </main>
    </SiteShell>
  );
}
