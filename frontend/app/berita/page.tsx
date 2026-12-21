import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { getArticles } from "@/lib/api/endpoints";
import { adaptArticleList } from "@/lib/adapters/listing";
import { ArticleListGrid } from "@/components/listing/article-list-grid";
import { PaginationNav } from "@/components/listing/pagination-nav";
import { SiteShell } from "@/components/site-shell/site-shell";

type SearchParams = { page?: string };

export const metadata: Metadata = {
  title: "Seluruh Berita",
  description: "Indeks lengkap seluruh berita terbit di Lampung Geh.",
};

export default function AllNewsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-6xl px-4 py-16 text-center text-muted sm:px-6">
          Memuat seluruh berita…
        </main>
      }
    >
      <AllNewsContent searchParams={searchParams} />
    </Suspense>
  );
}

async function AllNewsContent({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const { page } = await searchParams;
  const pageNumber = Math.max(1, Number.parseInt(page ?? "1", 10) || 1);

  const list = adaptArticleList(
    await getArticles({ page: pageNumber, per_page: 12 }),
  );

  return (
    <SiteShell>
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        <nav aria-label="Breadcrumb" className="text-xs text-muted">
          <Link href="/" className="hover:text-brand">
            Beranda
          </Link>
          <span aria-hidden="true"> / </span>
          <span className="text-body">Seluruh Berita</span>
        </nav>

        <header className="mt-4 border-b border-border-subtle pb-5">
          <h1 className="font-serif text-3xl font-extrabold text-heading sm:text-4xl">
            Seluruh Berita
          </h1>
          <p className="mt-2 text-sm text-muted">
            Indeks lengkap seluruh berita yang telah terbit
            {list.pagination ? ` (${list.pagination.total} berita)` : ""}
          </p>
        </header>

        <div className="mt-8">
          <ArticleListGrid items={list.items} />
        </div>

        <PaginationNav pagination={list.pagination} basePath="/berita" />
      </main>
    </SiteShell>
  );
}
