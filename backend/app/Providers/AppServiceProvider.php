<?php

namespace App\Providers;

use App\Models\Advertisement;
use App\Models\Article;
use App\Models\Category;
use App\Models\Comment;
use App\Models\LiveReportEntry;
use App\Models\MenuItem;
use App\Models\Page;
use App\Models\Tag;
use App\Models\User;
use App\Observers\AdvertisementObserver;
use App\Observers\ArticleObserver;
use App\Observers\CategoryObserver;
use App\Observers\CommentObserver;
use App\Observers\LiveReportEntryObserver;
use App\Observers\MenuItemObserver;
use App\Observers\PageObserver;
use App\Observers\TagObserver;
use App\Observers\UserObserver;
use App\Support\SecurityAuditLogger;
use Illuminate\Auth\Events\Failed;
use Illuminate\Auth\Events\Lockout;
use Illuminate\Auth\Events\Login;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;
use Spatie\Permission\Events\RoleAttachedEvent;
use Spatie\Permission\Events\RoleDetachedEvent;
use Spatie\Permission\Models\Role;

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
        Advertisement::observe(AdvertisementObserver::class);
        Article::observe(ArticleObserver::class);
        LiveReportEntry::observe(LiveReportEntryObserver::class);
        Comment::observe(CommentObserver::class);
        Category::observe(CategoryObserver::class);
        Tag::observe(TagObserver::class);
        Page::observe(PageObserver::class);
        MenuItem::observe(MenuItemObserver::class);
        User::observe(UserObserver::class);

        Password::defaults(fn (): Password => Password::min(12)->mixedCase()->letters()->numbers());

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

        RateLimiter::for('comment-submit', function (Request $request) {
            return Limit::perMinutes(10, 3)->by($request->ip())->response(function (Request $request, array $headers) {
                return response()->json([
                    'message' => 'Terlalu banyak percobaan komentar. Silakan coba lagi nanti.',
                ], 429, $headers);
            });
        });

        RateLimiter::for('article-view', function (Request $request) {
            return Limit::perMinute(20)->by($request->ip().'|'.$request->route('id'))->response(function (Request $request, array $headers) {
                return response()->json([
                    'message' => 'Terlalu banyak permintaan. Silakan coba lagi nanti.',
                ], 429, $headers);
            });
        });

        $this->registerSecurityAuditListeners();
    }

    /**
     * Pasang listener audit keamanan untuk event autentikasi dan perubahan role.
     */
    private function registerSecurityAuditListeners(): void
    {
        Event::listen(Login::class, function (Login $event): void {
            SecurityAuditLogger::record('auth.login', [
                'guard' => (string) $event->guard,
                'user_id' => $event->user?->getAuthIdentifier(),
            ]);
        });

        Event::listen(Failed::class, function (Failed $event): void {
            SecurityAuditLogger::record('auth.login_failed', [
                'guard' => (string) $event->guard,
                'email' => $event->credentials['email'] ?? null,
            ]);
        });

        Event::listen(Lockout::class, function (Lockout $event): void {
            SecurityAuditLogger::record('auth.lockout', [
                'path' => $event->request->path(),
            ]);
        });

        $logRoleChange = function (string $eventName, mixed $rolesOrIds, mixed $model): void {
            if (! $model instanceof User) {
                return;
            }

            SecurityAuditLogger::record($eventName, [
                'user_id' => $model->getKey(),
                'roles' => self::roleIdentifiers($rolesOrIds),
            ]);
        };

        Event::listen(RoleAttachedEvent::class, fn (RoleAttachedEvent $event) => $logRoleChange('user.role_attached', $event->rolesOrIds, $event->model));
        Event::listen(RoleDetachedEvent::class, fn (RoleDetachedEvent $event) => $logRoleChange('user.role_detached', $event->rolesOrIds, $event->model));
    }

    /**
     * @return array<int, mixed>
     */
    private static function roleIdentifiers(mixed $rolesOrIds): array
    {
        $roles = $rolesOrIds instanceof Collection
            ? $rolesOrIds->all()
            : (is_array($rolesOrIds) ? $rolesOrIds : [$rolesOrIds]);

        return collect($roles)
            ->map(fn (mixed $role): mixed => $role instanceof Role ? $role->getKey() : $role)
            ->values()
            ->all();
    }
}
