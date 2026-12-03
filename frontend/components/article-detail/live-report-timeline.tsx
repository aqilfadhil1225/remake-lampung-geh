import type { ArticleDetailView } from "@/lib/adapters/article-detail";

export function LiveReportTimeline({
  entries,
  liveStatus,
}: {
  entries: ArticleDetailView["liveReportEntries"];
  liveStatus: ArticleDetailView["liveStatus"];
}) {
  if (entries.length === 0) return null;

  const isLive = liveStatus === "live";

  return (
    <section className="mt-10 rounded-xl border border-border-subtle bg-surface p-5 sm:p-7">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-extrabold text-heading">
          Kronologi Live Report
        </h2>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wide ${
            isLive ? "bg-brand text-white" : "bg-surface-elevated text-muted"
          }`}
        >
          {isLive && (
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
          )}
          {isLive ? "LIVE" : "SELESAI"}
        </span>
      </div>

      <ol className="mt-6 space-y-6 border-l-2 border-border-subtle pl-5">
        {entries.map((entry) => (
          <li key={entry.id} className="relative">
            <span
              className={`absolute -left-[27px] top-1.5 h-3 w-3 rounded-full border-2 border-canvas ${
                isLive ? "bg-brand" : "bg-muted"
              }`}
            />
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <time className="text-sm font-bold text-brand">
                {entry.timeWib}
              </time>
              <span className="text-xs text-muted">{entry.authorName}</span>
            </div>
            <h3 className="mt-1 text-base font-bold text-heading">
              {entry.title}
            </h3>
            {entry.imageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={entry.imageUrl}
                alt={entry.title}
                loading="lazy"
                className="mt-3 w-full rounded-lg border border-border-subtle object-cover"
              />
            )}
            {entry.content && (
              <div
                className="article-prose mt-3 text-sm [&_p]:mb-2 [&_p]:text-sm [&_p]:leading-6"
                dangerouslySetInnerHTML={{ __html: entry.content }}
              />
            )}
            {entry.publishedAt && (
              <p className="mt-2 text-xs text-muted">{entry.publishedAt}</p>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
