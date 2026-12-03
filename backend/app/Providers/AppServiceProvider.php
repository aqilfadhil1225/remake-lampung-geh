<?php

namespace App\Providers;

use App\Models\Article;
use App\Models\Category;
use App\Models\Comment;
use App\Models\LiveReportEntry;
use App\Models\Page;
use App\Models\Tag;
use App\Observers\ArticleObserver;
use App\Observers\CategoryObserver;
use App\Observers\CommentObserver;
use App\Observers\LiveReportEntryObserver;
use App\Observers\PageObserver;
use App\Observers\TagObserver;
use Illuminate\Http\Request;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Article::observe(ArticleObserver::class);
        LiveReportEntry::observe(LiveReportEntryObserver::class);
        Comment::observe(CommentObserver::class);
        Category::observe(CategoryObserver::class);
        Tag::observe(TagObserver::class);
        Page::observe(PageObserver::class);

        RateLimiter::for('public-api', function (Request $request) {
            $expected = (string) config('services.internal_api.key');

            if ($expected !== '' && is_string($request->header('X-API-Key')) && hash_equals($expected, $request->header('X-API-Key'))) {
                return Limit::none();
            }

            return Limit::perMinute(60)->by($request->ip());
        });

        // Public read-only GET endpoints under /api/v1. Separate bucket from
        // write endpoints (comment-submit, article-view) so heavy listing
        // traffic never consumes mutation limits.
        RateLimiter::for('api-public-read', function (Request $request) {
            return Limit::perMinute(180)->by($request->ip());
        });

        // Article view ping — write endpoint, keyed per IP + article.
        RateLimiter::for('article-view', function (Request $request) {
            $articleId = $request->route('id') ?? $request->input('article_id', 'unknown');

            return Limit::perMinute(20)->by($request->ip().'|'.$articleId);
        });

        RateLimiter::for('comment-submit', function (Request $request) {
            return Limit::perMinutes(10, 3)->by($request->ip())->response(function (Request $request, array $headers) {
                return response()->json([
                    'message' => 'Terlalu banyak percobaan komentar. Silakan coba lagi nanti.',
                ], 429, $headers);
            });
        });
    }
}
