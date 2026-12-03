<?php

namespace Tests\Feature;

use App\Models\Article;
use App\Models\Category;
use Database\Seeders\CategorySeeder;
use Database\Seeders\DevSampleSeeder;
use Database\Seeders\PageSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\TagSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DevSampleSeederTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $_ENV['DEV_SAMPLE_PASSWORD'] = $_ENV['DEV_SAMPLE_PASSWORD'] ?? 'test-dev-password';
        $_SERVER['DEV_SAMPLE_PASSWORD'] = $_ENV['DEV_SAMPLE_PASSWORD'];
    }

    public function test_dev_sample_seeder_is_idempotent_and_covers_all_categories(): void
    {
        $this->seed([
            RoleSeeder::class,
            CategorySeeder::class,
            TagSeeder::class,
            PageSeeder::class,
        ]);

        $this->seed(DevSampleSeeder::class);
        $firstRun = Article::where('status', 'published')->count();

        $this->seed(DevSampleSeeder::class);
        $secondRun = Article::where('status', 'published')->count();

        $this->assertSame($firstRun, $secondRun, 'DevSampleSeeder tidak idempoten: jumlah artikel berubah antar run.');
        $this->assertGreaterThanOrEqual(45, $secondRun);

        $categoriesWithoutPublishedArticles = Category::query()
            ->whereDoesntHave('articles', fn ($query) => $query->where('status', 'published'))
            ->count();

        $this->assertSame(0, $categoriesWithoutPublishedArticles, 'Masih ada kategori tanpa artikel published.');
    }
}
