<?php

namespace Tests\Feature;

use App\Models\Advertisement;
use App\Models\User;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class AdvertisementTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Cache::flush();
        Http::fake();
        $this->seed(RoleSeeder::class);
    }

    public function test_ads_endpoint_returns_only_active_and_non_expired_ads(): void
    {
        $activeAd = Advertisement::query()->create([
            'title' => 'Banner Aktif',
            'slot' => Advertisement::SLOT_HOME_TOP,
            'image_path' => 'ads/active.webp',
            'target_url' => 'https://lampunggehnews.com',
            'is_active' => true,
            'starts_at' => now()->subDay(),
            'expires_at' => now()->addDays(7),
            'sort_order' => 1,
        ]);

        Advertisement::query()->create([
            'title' => 'Banner Kedaluwarsa',
            'slot' => Advertisement::SLOT_HOME_TOP,
            'image_path' => 'ads/expired.webp',
            'is_active' => true,
            'starts_at' => now()->subDays(10),
            'expires_at' => now()->subMinute(),
            'sort_order' => 2,
        ]);

        Advertisement::query()->create([
            'title' => 'Banner Terjadwal',
            'slot' => Advertisement::SLOT_SIDEBAR,
            'image_path' => 'ads/scheduled.webp',
            'is_active' => true,
            'starts_at' => now()->addDay(),
            'expires_at' => now()->addDays(10),
            'sort_order' => 3,
        ]);

        Advertisement::query()->create([
            'title' => 'Banner Nonaktif',
            'slot' => Advertisement::SLOT_SIDEBAR,
            'image_path' => 'ads/inactive.webp',
            'is_active' => false,
            'sort_order' => 4,
        ]);

        $sidebarAd = Advertisement::query()->create([
            'title' => 'Sidebar Aktif Tanpa Batas',
            'slot' => Advertisement::SLOT_SIDEBAR,
            'image_path' => 'ads/sidebar.webp',
            'is_active' => true,
            'sort_order' => 5,
        ]);

        $response = $this->getJson('/api/v1/ads');
        $response->assertOk();
        $response->assertJsonCount(2, 'data');
        $response->assertJsonPath('data.0.id', $activeAd->id);
        $response->assertJsonPath('data.1.id', $sidebarAd->id);

        $filtered = $this->getJson('/api/v1/ads?slot=sidebar');
        $filtered->assertOk();
        $filtered->assertJsonCount(1, 'data');
        $filtered->assertJsonPath('data.0.id', $sidebarAd->id);
    }

    public function test_admin_can_access_filament_advertisements_page(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('admin');

        $this->actingAs($admin)
            ->get('/admin/advertisements')
            ->assertOk();
    }

    public function test_reporter_cannot_access_filament_advertisements_page(): void
    {
        $reporter = User::factory()->create();
        $reporter->assignRole('reporter');

        $this->actingAs($reporter)
            ->get('/admin/advertisements')
            ->assertForbidden();
    }
}
