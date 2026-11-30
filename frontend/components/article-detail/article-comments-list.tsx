import type { ArticleDetailView } from "@/lib/adapters/article-detail";

function CommentItem({
  comment,
}: {
  comment: ArticleDetailView["comments"][number];
}) {
  return (
    <li className="rounded-lg border border-border-subtle bg-canvas p-4">
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        {comment.guestWebsite ? (
          <a
            href={comment.guestWebsite}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-bold text-brand hover:underline"
          >
            {comment.guestName}
          </a>
        ) : (
          <span className="text-sm font-bold text-heading">
            {comment.guestName}
          </span>
        )}
        <time className="text-xs text-muted">{comment.createdAt}</time>
      </div>
      <p className="mt-2 whitespace-pre-line text-sm leading-6 text-body">
        {comment.content}
      </p>
      {comment.replies.length > 0 && (
        <ul className="mt-4 space-y-3 border-l-2 border-border-subtle pl-4">
          {comment.replies.map((reply) => (
            <li
              key={reply.id}
              className="rounded-lg bg-surface p-3"
            >
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                {reply.guestWebsite ? (
                  <a
                    href={reply.guestWebsite}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-bold text-brand hover:underline"
                  >
                    {reply.guestName}
                  </a>
                ) : (
                  <span className="text-sm font-bold text-heading">
                    {reply.guestName}
                  </span>
                )}
                <time className="text-xs text-muted">{reply.createdAt}</time>
              </div>
              <p className="mt-2 whitespace-pre-line text-sm leading-6 text-body">
                {reply.content}
              </p>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

export function ArticleCommentsList({
  comments,
}: {
  comments: ArticleDetailView["comments"];
}) {
  if (comments.length === 0) return null;

  return (
    <section className="mt-10 border-t border-border-subtle pt-8">
      <h2 className="text-lg font-extrabold text-heading">
        Komentar ({comments.length})
      </h2>
      <ul className="mt-5 space-y-4">
        {comments.map((comment) => (
          <CommentItem key={comment.id} comment={comment} />
        ))}
      </ul>
    </section>
  );
}
