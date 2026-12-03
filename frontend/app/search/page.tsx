import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { getArticles } from "@/lib/api/endpoints";
import { adaptArticleList } from "@/lib/adapters/listing";
import { ArticleListGrid } from "@/components/listing/article-list-grid";
import { PaginationNav } from "@/components/listing/pagination-nav";
import { SiteShell } from "@/components/site-shell/site-shell";

type SearchParams = { q?: string; page?: string };

const MAX_QUERY_LENGTH = 120;

export const metadata: Metadata = {
  title: "Pencarian",
  description: "Cari berita terkini di Lampung Geh.",
};

export default function SearchPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-6xl px-4 py-16 text-center text-muted sm:px-6">
          Mencari…
        </main>
      }
    >
      <SearchContent searchParams={searchParams} />
    </Suspense>
  );
}

async function SearchContent({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const { q, page } = await searchParams;
  const query = (q ?? "").trim().slice(0, MAX_QUERY_LENGTH);
  const pageNumber = Math.max(1, Number.parseInt(page ?? "1", 10) || 1);

  const list = query
    ? adaptArticleList(
        await getArticles({ q: query, page: pageNumber }),
      )
    : { items: [], pagination: null, context: null };

  return (
    <SiteShell>
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        <nav aria-label="Breadcrumb" className="text-xs text-muted">
          <Link href="/" className="hover:text-brand">
            Beranda
          </Link>
          <span aria-hidden="true"> / </span>
          <span className="text-body">Pencarian</span>
        </nav>

        <header className="mt-4 border-b border-border-subtle pb-5">
          <h1 className="font-serif text-3xl font-extrabold text-heading sm:text-4xl">
            Pencarian
          </h1>
          {query ? (
            <p className="mt-2 text-sm text-muted">
              Hasil pencarian untuk &ldquo;{query}&rdquo;
              {list.pagination ? ` (${list.pagination.total} berita)` : ""}
            </p>
          ) : null}
        </header>

        {!query ? (
          <p className="mt-8 rounded-xl border border-border-subtle bg-surface px-6 py-12 text-center text-sm text-muted">
            Masukkan kata kunci pada kolom pencarian untuk menemukan berita.
          </p>
        ) : (
          <>
            <div className="mt-8">
              <ArticleListGrid items={list.items} />
            </div>
            <PaginationNav
              pagination={list.pagination}
              basePath="/search"
              params={{ q: query }}
            />
          </>
        )}
      </main>
    </SiteShell>
  );
}
