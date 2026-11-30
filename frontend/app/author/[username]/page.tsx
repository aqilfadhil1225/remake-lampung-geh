import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getArticles, getAuthorProfile } from "@/lib/api/endpoints";
import { sanitizeUrl } from "@/lib/adapters/home";
import { adaptArticleList } from "@/lib/adapters/listing";
import { ArticleListGrid } from "@/components/listing/article-list-grid";
import { PaginationNav } from "@/components/listing/pagination-nav";
import { SiteShell } from "@/components/site-shell/site-shell";

type RouteParams = { username: string };
type SearchParams = { page?: string };

export async function generateMetadata({
  params,
}: {
  params: Promise<RouteParams>;
}): Promise<Metadata> {
  const { username } = await params;
  const profile = await getAuthorProfile(username);
  if (!profile) {
    notFound();
  }
  const { author } = profile;
  return {
    title: `Penulis : ${author.name}`,
    description:
      author.bio ?? `Artikel karya ${author.name} di Lampung Geh.`,
  };
}

export default function AuthorPage({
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
          Memuat profil penulis…
        </main>
      }
    >
      <AuthorContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function AuthorContent({
  params,
  searchParams,
}: {
  params: Promise<RouteParams>;
  searchParams: Promise<SearchParams>;
}) {
  const [{ username }, { page }] = await Promise.all([params, searchParams]);
  const profile = await getAuthorProfile(username);
  if (!profile) {
    notFound();
  }

  const pageNumber = Math.max(1, Number.parseInt(page ?? "1", 10) || 1);
  const list = adaptArticleList(
    await getArticles({ author: username, page: pageNumber }),
  );

  const { author } = profile;
  const avatar = sanitizeUrl(author.avatar_url ?? null, "");
  const basePath = `/author/${encodeURIComponent(username)}`;

  return (
    <SiteShell>
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        <nav aria-label="Breadcrumb" className="text-xs text-muted">
          <Link href="/" className="hover:text-brand">
            Beranda
          </Link>
          <span aria-hidden="true"> / </span>
          <span className="text-body">{author.name}</span>
        </nav>

        <header className="mt-4 flex flex-wrap items-center gap-4 border-b border-border-subtle pb-6">
          {avatar && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatar}
              alt={author.name}
              className="h-16 w-16 rounded-full border border-border-subtle object-cover"
            />
          )}
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-brand">
              Penulis
            </p>
            <h1 className="mt-1 font-serif text-3xl font-extrabold text-heading sm:text-4xl">
              {author.name}
            </h1>
            <p className="mt-1 text-sm text-muted">@{author.username}</p>
            {author.bio && (
              <p className="mt-2 max-w-2xl text-sm text-body">{author.bio}</p>
            )}
          </div>
        </header>

        <div className="mt-8">
          <ArticleListGrid items={list.items} />
        </div>

        <PaginationNav pagination={list.pagination} basePath={basePath} />
      </main>
    </SiteShell>
  );
}
