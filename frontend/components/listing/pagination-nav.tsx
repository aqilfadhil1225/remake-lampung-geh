import Link from "next/link";
import type { PaginationMeta } from "@/lib/adapters/listing";

function buildHref(
  basePath: string,
  extraParams: Record<string, string | undefined>,
  page: number,
): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(extraParams)) {
    if (value) params.set(key, value);
  }
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `${basePath}?${query}` : basePath;
}

function pageWindow(current: number, last: number): number[] {
  const windowSize = 7;
  let start = Math.max(1, current - Math.floor(windowSize / 2));
  const end = Math.min(last, start + windowSize - 1);
  start = Math.max(1, end - windowSize + 1);
  const pages: number[] = [];
  for (let page = start; page <= end; page += 1) {
    pages.push(page);
  }
  return pages;
}

export function PaginationNav({
  pagination,
  basePath,
  params = {},
}: {
  pagination: PaginationMeta | null;
  basePath: string;
  params?: Record<string, string | undefined>;
}) {
  if (!pagination || pagination.lastPage <= 1) return null;

  const { currentPage, lastPage } = pagination;
  const pages = pageWindow(currentPage, lastPage);
  const linkClass =
    "inline-flex h-9 min-w-9 items-center justify-center rounded-md border border-border-subtle bg-canvas px-2 text-sm font-semibold text-body hover:border-brand hover:text-brand";
  const activeClass =
    "inline-flex h-9 min-w-9 items-center justify-center rounded-md border border-brand bg-brand px-2 text-sm font-bold text-white";
  const disabledClass =
    "inline-flex h-9 min-w-9 cursor-not-allowed items-center justify-center rounded-md border border-border-subtle bg-surface px-2 text-sm font-semibold text-muted";

  return (
    <nav
      aria-label="Navigasi halaman"
      className="mt-8 flex flex-wrap items-center justify-center gap-2"
    >
      {currentPage > 1 ? (
        <Link
          href={buildHref(basePath, params, currentPage - 1)}
          className={linkClass}
          rel="prev"
        >
          ← Sebelumnya
        </Link>
      ) : (
        <span className={disabledClass} aria-disabled="true">
          ← Sebelumnya
        </span>
      )}

      {pages[0] > 1 && (
        <>
          <Link href={buildHref(basePath, params, 1)} className={linkClass}>
            1
          </Link>
          {pages[0] > 2 && <span className="text-muted">…</span>}
        </>
      )}

      {pages.map((page) =>
        page === currentPage ? (
          <span key={page} className={activeClass} aria-current="page">
            {page}
          </span>
        ) : (
          <Link
            key={page}
            href={buildHref(basePath, params, page)}
            className={linkClass}
          >
            {page}
          </Link>
        ),
      )}

      {pages[pages.length - 1] < lastPage && (
        <>
          {pages[pages.length - 1] < lastPage - 1 && (
            <span className="text-muted">…</span>
          )}
          <Link
            href={buildHref(basePath, params, lastPage)}
            className={linkClass}
          >
            {lastPage}
          </Link>
        </>
      )}

      {currentPage < lastPage ? (
        <Link
          href={buildHref(basePath, params, currentPage + 1)}
          className={linkClass}
          rel="next"
        >
          Berikutnya →
        </Link>
      ) : (
        <span className={disabledClass} aria-disabled="true">
          Berikutnya →
        </span>
      )}
    </nav>
  );
}
