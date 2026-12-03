<?php

namespace App\Observers;

use App\Models\Article;
use App\Observers\Concerns\HandlesPublicRevalidation;
use App\Support\SecurityAuditLogger;

class ArticleObserver
{
    use HandlesPublicRevalidation;

    public function saved(Article $article): void
    {
        $this->logStatusTransition($article);

        $isPublished = $article->status === 'published';
        $wasPublished = $article->getOriginal('status') === 'published';
        $becamePublished = $isPublished
            && ! $wasPublished
            && ($article->wasChanged('status') || $article->getOriginal('status') === null);
        $wasArchived = $article->status === 'archived'
            && $article->wasChanged('status')
            && $wasPublished;

        if ($wasArchived) {
            $this->flushPublicApiCaches();
            $this->dispatchNextRevalidation(
                'article.archived',
                $this->articleRevalidationPaths($article),
                $this->articleRevalidationTags($article),
            );

            return;
        }

        if (! $isPublished) {
            return;
        }

        $event = $becamePublished
            ? 'article.published'
            : 'article.updated';

        $this->flushPublicApiCaches();
        $this->dispatchNextRevalidation(
            $event,
            $this->articleRevalidationPaths($article),
            $this->articleRevalidationTags($article),
        );
    }

    public function deleted(Article $article): void
    {
        SecurityAuditLogger::record('article.deleted', [
            'article_id' => $article->id,
            'status' => $article->status,
        ]);

        if ($article->status !== 'published') {
            return;
        }

        $this->flushPublicApiCaches();
        $this->dispatchNextRevalidation(
            'article.archived',
            $this->articleRevalidationPaths($article),
            $this->articleRevalidationTags($article),
        );
    }

    /**
     * Catat transisi status artikel yang berdampak keamanan/publikasi.
     */
    private function logStatusTransition(Article $article): void
    {
        if (! $article->wasChanged('status') || $article->getOriginal('status') === null) {
            return;
        }

        $from = $article->getOriginal('status');
        $to = $article->status;

        if (! in_array($to, ['published', 'archived'], true)) {
            return;
        }

        SecurityAuditLogger::record('article.status_changed', [
            'article_id' => $article->id,
            'from' => $from,
            'to' => $to,
        ]);
    }
}
