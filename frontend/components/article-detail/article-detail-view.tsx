import Link from "next/link";
import type { ArticleDetailView as ArticleDetailViewModel } from "@/lib/adapters/article-detail";
import { LiveReportTimeline } from "@/components/article-detail/live-report-timeline";
import { ArticleCommentsList } from "@/components/article-detail/article-comments-list";
import { ArticleBookmarkButton } from "@/components/article-detail/article-bookmark-button";
import { ArticleViewBeacon } from "@/components/article-detail/article-view-beacon";
import { AdSlot, type AdvertisementItem } from "@/components/ads/ad-slot";

export function ArticleDetailView({
  article,
  ads,
}: {
  article: ArticleDetailViewModel;
  ads?: AdvertisementItem[];
}) {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
      <ArticleViewBeacon articleId={article.id} />

      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-2 text-xs text-muted"
      >
        <Link href="/" className="hover:text-brand">
          Beranda
        </Link>
        <span aria-hidden="true">/</span>
        {article.categoryParentName && (
          <>
            <span>{article.categoryParentName}</span>
            <span aria-hidden="true">/</span>
          </>
        )}
        {article.categoryUrl ? (
          <Link href={article.categoryUrl} className="hover:text-brand">
            {article.categoryName}
          </Link>
        ) : (
          <span>{article.categoryName}</span>
        )}
        <span aria-hidden="true">/</span>
        <span className="text-body">{article.region}</span>
      </nav>

      <header className="mt-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded bg-brand px-2 py-1 text-xs font-bold uppercase tracking-wide text-white">
            {article.categoryName}
          </span>
          <span className="rounded bg-surface px-2 py-1 text-xs font-semibold text-muted">
            {article.region}
          </span>
          {article.isLive && (
            <span className="inline-flex items-center gap-1.5 rounded bg-brand px-2 py-1 text-xs font-bold uppercase tracking-wide text-white">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
              Live
            </span>
          )}
          {article.isSponsored && article.sponsorName && (
            <span className="rounded bg-surface-elevated px-2 py-1 text-xs font-semibold text-muted">
              Sponsored: {article.sponsorName}
            </span>
          )}
        </div>

        <h1 className="mt-4 font-serif text-3xl font-extrabold leading-tight text-heading sm:text-4xl">
          {article.title}
        </h1>

        {article.excerpt && (
          <p className="mt-4 font-serif text-lg leading-8 text-body">
            {article.excerpt}
          </p>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-y border-border-subtle py-3 text-sm text-muted">
          <span className="font-semibold text-heading">
            {article.authorName}
          </span>
          {article.editorName && (
            <span>Editor: {article.editorName}</span>
          )}
          <time>{article.publishedAt}</time>
          <span>{article.readTimeMinutes} menit baca</span>
          <span>{article.viewsCount.toLocaleString("id-ID")} tayangan</span>
          <ArticleBookmarkButton articleId={article.id} />
        </div>
      </header>

      {article.hero && (
        <figure className="mt-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={article.hero.src}
            alt={article.hero.alt}
            width={article.hero.width}
            height={article.hero.height}
            className="w-full rounded-xl border border-border-subtle object-cover"
          />
          {(article.hero.caption || article.hero.credit) && (
            <figcaption className="mt-2 text-xs leading-5 text-muted">
              {article.hero.caption}
              {article.hero.credit && (
                <span className="block">{article.hero.credit}</span>
              )}
            </figcaption>
          )}
        </figure>
      )}

      {article.hasVideo && article.videoUrl && (
        <p className="mt-4 text-sm text-muted">
          Video terkait:{" "}
          <a
            href={article.videoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-brand hover:underline"
          >
            tonton di sumber eksternal
          </a>
        </p>
      )}

      <article
        className="article-prose mt-8 max-w-[75ch]"
        dangerouslySetInnerHTML={{ __html: article.sanitizedContent }}
      />

      {(article.type === "live_report" ||
        article.liveReportEntries.length > 0) && (
        <LiveReportTimeline
          entries={article.liveReportEntries}
          liveStatus={article.liveStatus}
        />
      )}

      {article.tags.length > 0 && (
        <div className="mt-8 flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wide text-muted">
            Tag:
          </span>
          {article.tags.map((tag) =>
            tag.url ? (
              <Link
                key={tag.slug}
                href={tag.url}
                className="rounded-full border border-border-subtle bg-surface px-3 py-1 text-xs font-semibold text-body hover:border-brand hover:text-brand"
              >
                {tag.name}
              </Link>
            ) : (
              <span
                key={tag.slug}
                className="rounded-full border border-border-subtle bg-surface px-3 py-1 text-xs font-semibold text-body"
              >
                {tag.name}
              </span>
            ),
          )}
        </div>
      )}

      <AdSlot slot="article_bottom" ads={ads} className="mt-10" />

      <ArticleCommentsList
        articleId={article.id}
        comments={article.comments}
      />

      {article.relatedArticles.length > 0 && (
        <section className="mt-12 border-t border-border-subtle pt-8">
          <h2 className="text-lg font-extrabold text-heading">
            Berita Terkait
          </h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {article.relatedArticles.map((related) => (
              <article
                key={related.id}
                className="overflow-hidden rounded-xl border border-border-subtle bg-canvas"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={related.image}
                  alt={related.title}
                  loading="lazy"
                  className="aspect-[16/9] w-full object-cover"
                />
                <div className="p-4">
                  <span className="text-xs font-bold uppercase tracking-wide text-brand">
                    {related.category}
                  </span>
                  <h3 className="mt-1 text-base font-bold leading-snug text-heading">
                    {related.href ? (
                      <Link href={related.href} className="hover:text-brand">
                        {related.title}
                      </Link>
                    ) : (
                      related.title
                    )}
                  </h3>
                  <p className="mt-2 line-clamp-2 text-sm text-muted">
                    {related.excerpt}
                  </p>
                  <p className="mt-3 text-xs text-muted">
                    {related.publishedAt} · {related.readTimeMinutes} menit baca
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
