<?php

namespace App\Observers;

use App\Models\Comment;
use App\Observers\Concerns\HandlesPublicRevalidation;
use App\Support\SecurityAuditLogger;

class CommentObserver
{
    use HandlesPublicRevalidation;

    public function saved(Comment $comment): void
    {
        $this->logModeration($comment);

        $isApproved = $comment->status === 'approved';
        $wasApproved = $comment->wasChanged('status')
            && $comment->getOriginal('status') === 'approved';

        if (! $isApproved && ! $wasApproved) {
            return;
        }

        $article = $comment->article;

        if ($article === null) {
            return;
        }

        $this->flushHomeAndSidebarCaches();
        $this->dispatchNextRevalidation(
            'comment.approved',
            $this->articleRevalidationPaths($article),
            ['sidebar', 'article:'.$article->id],
        );
    }

    /**
     * Catat keputusan moderasi komentar (approved/rejected/spam).
     */
    private function logModeration(Comment $comment): void
    {
        if (! $comment->wasChanged('status') || $comment->getOriginal('status') === null) {
            return;
        }

        $to = $comment->status;

        if (! in_array($to, ['approved', 'rejected', 'spam'], true)) {
            return;
        }

        SecurityAuditLogger::record('comment.moderated', [
            'comment_id' => $comment->id,
            'article_id' => $comment->article_id,
            'from' => $comment->getOriginal('status'),
            'to' => $to,
        ]);
    }
}
