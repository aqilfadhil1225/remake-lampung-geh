import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getArticles, getTags } from "@/lib/api/endpoints";
import type { Tag } from "@/lib/api/endpoints";
import { adaptArticleList } from "@/lib/adapters/listing";
import { ArticleListGrid } from "@/components/listing/article-list-grid";
import { PaginationNav } from "@/components/listing/pagination-nav";
import { SiteShell } from "@/components/site-shell/site-shell";

type RouteParams = { slug: string };
type SearchParams = { page?: string };

async function resolveTag(slug: string): Promise<Tag | null> {
  const tags = await getTags();
  const normalized = slug.trim().toLowerCase();
  return (
    tags.find((tag) => tag.slug.trim().toLowerCase() === normalized) ?? null
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<RouteParams>;
}): Promise<Metadata> {
  const { slug } = await params;
  const tag = await resolveTag(slug);
  if (!tag) {
    notFound();
  }
  return {
    title: `Tag : ${tag.name}`,
    description: `Berita bertema ${tag.name} di Lampung Geh.`,
  };
}

export default function TagPage({
  params,
  searchParams,
}: {
  params: Promise<RouteParams>;
  searchParams: Promise<SearchParams>;
}) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-6xl px-4 py-16 text-center text-muted sm:px-6">
          Memuat tag…
        </main>
      }
    >
      <TagContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function TagContent({
  params,
  searchParams,
}: {
  params: Promise<RouteParams>;
  searchParams: Promise<SearchParams>;
}) {
  const [{ slug }, { page }] = await Promise.all([params, searchParams]);
  const tag = await resolveTag(slug);
  if (!tag) {
    notFound();
  }

  const pageNumber = Math.max(1, Number.parseInt(page ?? "1", 10) || 1);
  const list = adaptArticleList(
    await getArticles({ tag: tag.slug, page: pageNumber }),
  );

  const basePath = `/tag/${tag.slug}`;

  return (
    <SiteShell>
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        <nav aria-label="Breadcrumb" className="text-xs text-muted">
          <Link href="/" className="hover:text-brand">
            Beranda
          </Link>
          <span aria-hidden="true"> / </span>
          <span className="text-body">{tag.name}</span>
        </nav>

        <header className="mt-4 border-b border-border-subtle pb-5">
          <p className="text-xs font-bold uppercase tracking-wide text-brand">
            {tag.type === "region" ? "Tag Daerah" : "Tag Topik"}
          </p>
          <h1 className="mt-1 font-serif text-3xl font-extrabold text-heading sm:text-4xl">
            {tag.name}
          </h1>
        </header>

        <div className="mt-8">
          <ArticleListGrid items={list.items} />
        </div>

        <PaginationNav pagination={list.pagination} basePath={basePath} />
      </main>
    </SiteShell>
  );
}
