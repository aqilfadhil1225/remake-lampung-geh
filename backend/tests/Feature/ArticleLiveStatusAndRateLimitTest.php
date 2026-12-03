<?php

namespace Tests\Feature;

use App\Models\Article;
use Database\Seeders\CategorySeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Tests\TestCase;

class ArticleLiveStatusAndRateLimitTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(CategorySeeder::class);
    }

    public function test_live_status_is_cleared_when_type_changes_from_live_report_to_standard(): void
    {
        foreach (['live', 'ended'] as $liveStatus) {
            $article = Article::factory()->liveReport($liveStatus)->create();

            $this->assertSame($liveStatus, $article->fresh()->live_status);

            $article->type = 'standard';
            $article->save();

            $this->assertNull($article->fresh()->live_status);
        }
    }

    public function test_live_status_is_preserved_while_type_remains_live_report(): void
    {
        $article = Article::factory()->liveReport('live')->create();

        $article->title = 'Judul Diperbarui';
        $article->save();

        $this->assertSame('live', $article->fresh()->live_status);
        $this->assertSame('live_report', $article->fresh()->type);
    }

    public function test_public_read_rate_limit_does_not_consume_write_endpoint_limits(): void
    {
        // Dengan CACHE_STORE=database, hit rate limiter dari test lain dapat
        // tertinggal di tabel cache — kosongkan dulu agar hitungan deterministik.
        Cache::flush();

        $article = Article::factory()->create();

        // Exhaust the GET read bucket (180/min).
        for ($i = 0; $i < 180; $i++) {
            $this->getJson('/api/v1/articles')->assertOk();
        }

        $this->getJson('/api/v1/articles')->assertStatus(429);

        // Write endpoints use separate limiters and must still work.
        $this->postJson("/api/v1/articles/{$article->id}/view")
            ->assertStatus(202);

        // Turnstile menerima token non-kosong di environment testing,
        // jadi komentar berhasil dibuat (201) — yang penting BUKAN 429.
        $response = $this->postJson("/api/v1/articles/{$article->id}/comments", [
            'guest_name' => 'Penguji',
            'guest_email' => 'uji@example.test',
            'content' => 'Komentar uji rate limit.',
            'turnstile_token' => 'dummy',
        ]);

        $this->assertNotSame(429, $response->getStatusCode());
    }
}
