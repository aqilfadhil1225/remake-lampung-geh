"use client";

import { useState } from "react";
import type { ArticleDetailView } from "@/lib/adapters/article-detail";
import { ArticleCommentForm } from "@/components/article-detail/article-comment-form";

type CommentView = ArticleDetailView["comments"][number];
type ReplyTarget = { id: number; name: string };

function AuthorName({
  name,
  website,
}: {
  name: string;
  website?: string;
}) {
  if (website) {
    return (
      <a
        href={website}
        target="_blank"
        rel="noopener noreferrer"
        className="text-sm font-bold text-brand hover:underline"
      >
        {name}
      </a>
    );
  }
  return <span className="text-sm font-bold text-heading">{name}</span>;
}

function ReplyButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="text-xs font-semibold text-brand hover:underline"
    >
      Balas
    </button>
  );
}

function CommentItem({
  comment,
  onReply,
}: {
  comment: CommentView;
  onReply: (target: ReplyTarget) => void;
}) {
  const commentId = Number(comment.id);
  const canReply = Number.isFinite(commentId);

  return (
    <li className="rounded-lg border border-border-subtle bg-canvas p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <AuthorName name={comment.guestName} website={comment.guestWebsite} />
          <time className="text-xs text-muted">{comment.createdAt}</time>
        </div>
        {canReply && (
          <ReplyButton
            onClick={() =>
              onReply({ id: commentId, name: comment.guestName })
            }
          />
        )}
      </div>
      <p className="mt-2 whitespace-pre-line text-sm leading-6 text-body">
        {comment.content}
      </p>
      {comment.replies.length > 0 && (
        <ul className="mt-4 space-y-3 border-l-2 border-border-subtle pl-4">
          {comment.replies.map((reply) => (
            <li key={reply.id} className="rounded-lg bg-surface p-3">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <AuthorName
                  name={reply.guestName}
                  website={reply.guestWebsite}
                />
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
  articleId,
  comments,
}: {
  articleId: string;
  comments: ArticleDetailView["comments"];
}) {
  const [replyTarget, setReplyTarget] = useState<ReplyTarget | null>(null);

  return (
    <section className="mt-10 border-t border-border-subtle pt-8">
      <h2 className="text-lg font-extrabold text-heading">
        Komentar{comments.length > 0 ? ` (${comments.length})` : ""}
      </h2>

      <ArticleCommentForm
        articleId={articleId}
        parentId={replyTarget?.id ?? null}
        replyName={replyTarget?.name ?? null}
        onCancelReply={() => setReplyTarget(null)}
      />

      {comments.length === 0 ? (
        <p className="mt-4 text-sm text-muted">
          Belum ada komentar. Jadilah yang pertama berkomentar.
        </p>
      ) : (
        <ul className="mt-5 space-y-4">
          {comments.map((comment) => (
            <CommentItem
              key={comment.id}
              comment={comment}
              onReply={setReplyTarget}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
