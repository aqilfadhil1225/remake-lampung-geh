<?php

namespace Tests\Feature;

use App\Models\Article;
use App\Models\Category;
use App\Models\Comment;
use App\Models\User;
use App\Rules\AllowedVideoUrl;
use App\Support\SecurityAuditLogger;
use Database\Seeders\CategorySeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Auth\Events\Failed;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;
use Mockery;
use Tests\TestCase;

class OwaspSecurityHardeningTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Cache::flush();
        RateLimiter::clear('127.0.0.1');

        $this->seed([
            RoleSeeder::class,
            CategorySeeder::class,
        ]);
    }

    public function test_cors_rejects_unknown_origin_and_allows_configured_frontend(): void
    {
        $allowed = $this->getJson('/api/v1/articles', ['Origin' => 'http://127.0.0.1:3000']);
        $allowed->assertOk();
        $this->assertSame('http://127.0.0.1:3000', $allowed->headers->get('Access-Control-Allow-Origin'));

        $denied = $this->getJson('/api/v1/articles', ['Origin' => 'https://evil.example']);
        $denied->assertOk();
        $this->assertNull($denied->headers->get('Access-Control-Allow-Origin'));
    }

    public function test_security_headers_are_set_on_api_and_admin(): void
    {
        $api = $this->getJson('/api/v1/articles');
        $api->assertOk();
        $api->assertHeader('X-Content-Type-Options', 'nosniff');
        $api->assertHeader('X-Frame-Options', 'DENY');
        $api->assertHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
        $api->assertHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
        $api->assertHeader('Cross-Origin-Opener-Policy', 'same-origin');
        $this->assertNull($api->headers->get('X-Powered-By'));

        $admin = $this->get('/admin/login');
        $admin->assertOk();
        $admin->assertHeader('X-Frame-Options', 'SAMEORIGIN');
        $admin->assertHeader('X-Content-Type-Options', 'nosniff');
    }

    public function test_allowed_video_url_accepts_only_allowlisted_https_hosts(): void
    {
        $accepted = [
            'https://www.youtube.com/watch?v=abc123',
            'https://youtube.com/shorts/abc123',
            'https://m.youtube.com/watch?v=abc123',
            'https://youtu.be/abc123',
            'https://www.instagram.com/reel/abc/',
            'https://www.tiktok.com/@user/video/123',
            'https://vm.tiktok.com/ZMabc/',
            'https://vimeo.com/123456',
            'https://player.vimeo.com/video/123456',
        ];

        foreach ($accepted as $url) {
            $this->assertTrue(
                Validator::make(['video_url' => $url], ['video_url' => [new AllowedVideoUrl]])->passes(),
                "Expected {$url} to be accepted"
            );
        }

        $rejected = [
            'http://www.youtube.com/watch?v=abc123',
            'javascript:alert(1)',
            'http://127.0.0.1:8000/video',
            'https://169.254.169.254/latest/meta-data',
            'https://evil.com/youtube.com/watch?v=abc',
            'https://user:pass@youtube.com/watch?v=abc',
            'https://youtube.com.evil.com/watch?v=abc',
            'https://localhost/video',
            'https://files.internal/video',
            'not-a-url',
        ];

        foreach ($rejected as $url) {
            $this->assertFalse(
                Validator::make(['video_url' => $url], ['video_url' => [new AllowedVideoUrl]])->passes(),
                "Expected {$url} to be rejected"
            );
        }
    }

    public function test_article_model_rejects_disallowed_video_url_on_save(): void
    {
        $category = Category::firstOrFail();
        $author = User::factory()->create();

        $this->expectException(ValidationException::class);

        Article::factory()->create([
            'category_id' => $category->id,
            'author_id' => $author->id,
            'video_url' => 'https://evil.example.com/watch?v=abc',
        ]);
    }

    public function test_article_view_endpoint_is_rate_limited(): void
    {
        $article = Article::factory()->create([
            'status' => 'published',
            'published_at' => now(),
        ]);

        for ($i = 0; $i < 20; $i++) {
            $this->postJson("/api/v1/articles/{$article->id}/view")->assertStatus(202);
        }

        $this->postJson("/api/v1/articles/{$article->id}/view")
            ->assertStatus(429)
            ->assertJsonStructure(['message']);
    }

    public function test_password_defaults_enforce_min_length_and_complexity(): void
    {
        $weak = [
            'short',
            'alllowercasepassword1',
            'ALLUPPERCASEPASSWORD1',
            'NoDigitsHereAtAll!',
            'passwordpassword',
        ];

        foreach ($weak as $password) {
            $this->assertFalse(
                Validator::make(['password' => $password], ['password' => [Password::defaults()]])->passes(),
                "Expected weak password to be rejected: {$password}"
            );
        }

        $this->assertTrue(
            Validator::make(
                ['password' => 'Str0ngPassw0rd99'],
                ['password' => [Password::defaults()]]
            )->passes()
        );
    }

    public function test_security_audit_logger_records_events_without_sensitive_data(): void
    {
        $channel = Mockery::mock();
        Log::shouldReceive('channel')->with('security')->andReturn($channel);

        $channel->shouldReceive('info')
            ->once()
            ->with('auth.login_failed', Mockery::on(function (array $payload): bool {
                return ($payload['event'] ?? null) === 'auth.login_failed'
                    && ($payload['context']['email'] ?? null) === 'burung@example.test'
                    && ! array_key_exists('password', $payload['context']);
            }));

        event(new Failed('web', null, [
            'email' => 'burung@example.test',
            'password' => 'super-secret-password',
        ]));

        $channel->shouldReceive('info')
            ->once()
            ->with('comment.moderated', Mockery::on(function (array $payload): bool {
                return ($payload['context']['to'] ?? null) === 'spam';
            }));

        $comment = Comment::factory()->create(['status' => 'pending']);
        $comment->update(['status' => 'spam']);

        $channel->shouldReceive('info')
            ->once()
            ->with('user.is_active_changed', Mockery::on(function (array $payload): bool {
                return ($payload['context']['is_active'] ?? null) === false;
            }));

        $user = User::factory()->create();
        $user->update(['is_active' => false]);

        $channel->shouldReceive('info')
            ->once()
            ->with('test.sanitize', Mockery::on(function (array $payload): bool {
                $context = $payload['context'] ?? [];

                return ($context['safe'] ?? null) === 'value'
                    && ($context['nested']['keep'] ?? null) === 'yes'
                    && ! array_key_exists('password', $context)
                    && ! array_key_exists('api_key', $context)
                    && ! array_key_exists('token', $context['nested'] ?? []);
            }));

        SecurityAuditLogger::record('test.sanitize', [
            'password' => 'jangan-tersimpan',
            'api_key' => 'jangan-tersimpan',
            'nested' => ['token' => 'jangan-tersimpan', 'keep' => 'yes'],
            'safe' => 'value',
        ]);
    }

    public function test_public_endpoints_do_not_leak_sensitive_fields(): void
    {
        $author = User::factory()->create();

        $article = Article::factory()->create([
            'author_id' => $author->id,
            'status' => 'published',
            'published_at' => now(),
        ]);

        Comment::factory()->create([
            'article_id' => $article->id,
            'status' => 'approved',
            'guest_email' => 'rahasia@example.test',
            'ip_address' => '203.0.113.10',
            'user_agent' => 'SecretBot/1.0',
        ]);

        $forbidden = [
            '"guest_email"',
            '"ip_address"',
            '"user_agent"',
            '"remember_token"',
            '"password"',
            '"email"',
        ];

        $endpoints = [
            '/api/v1/home',
            '/api/v1/articles',
            '/api/v1/authors/'.$author->username,
        ];

        foreach ($endpoints as $endpoint) {
            $response = $this->getJson($endpoint);
            $response->assertOk();
            $content = $response->getContent();

            foreach ($forbidden as $needle) {
                $this->assertStringNotContainsString(
                    $needle,
                    $content,
                    "Endpoint {$endpoint} leaked {$needle}"
                );
            }
        }
    }
}
