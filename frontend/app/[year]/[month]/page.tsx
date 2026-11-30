import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getArticles } from "@/lib/api/endpoints";
import { adaptArticleList } from "@/lib/adapters/listing";
import { ArticleListGrid } from "@/components/listing/article-list-grid";
import { PaginationNav } from "@/components/listing/pagination-nav";
import { SiteShell } from "@/components/site-shell/site-shell";

type RouteParams = { year: string; month: string };
type SearchParams = { page?: string };

const MONTH_NAMES = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

function isValidArchive(year: string, month: string): boolean {
  return /^\d{4}$/.test(year) && /^(0[1-9]|1[0-2])$/.test(month);
}

function archiveLabel(year: string, month: string): string {
  return `${MONTH_NAMES[Number.parseInt(month, 10) - 1]} ${year}`;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<RouteParams>;
}): Promise<Metadata> {
  const { year, month } = await params;
  if (!isValidArchive(year, month)) {
    notFound();
  }
  const label = archiveLabel(year, month);
  return {
    title: `Archives : ${label}`,
    description: `Arsip berita ${label} di Lampung Geh.`,
  };
}

export default function ArchivePage({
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
          Memuat arsip…
        </main>
      }
    >
      <ArchiveContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function ArchiveContent({
  params,
  searchParams,
}: {
  params: Promise<RouteParams>;
  searchParams: Promise<SearchParams>;
}) {
  const [{ year, month }, { page }] = await Promise.all([
    params,
    searchParams,
  ]);
  if (!isValidArchive(year, month)) {
    notFound();
  }

  const pageNumber = Math.max(1, Number.parseInt(page ?? "1", 10) || 1);
  const list = adaptArticleList(
    await getArticles({ year, month, page: pageNumber }),
  );

  const label = archiveLabel(year, month);
  const basePath = `/${year}/${month}`;

  return (
    <SiteShell>
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        <nav aria-label="Breadcrumb" className="text-xs text-muted">
          <Link href="/" className="hover:text-brand">
            Beranda
          </Link>
          <span aria-hidden="true"> / </span>
          <span className="text-body">Arsip {label}</span>
        </nav>

        <header className="mt-4 border-b border-border-subtle pb-5">
          <h1 className="font-serif text-3xl font-extrabold text-heading sm:text-4xl">
            Arsip : {label}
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
