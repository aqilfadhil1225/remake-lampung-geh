<?php

namespace Tests\Feature;

use App\Filament\Resources\MenuItemResource\Pages\ListMenuItems;
use App\Models\Category;
use App\Models\MenuItem;
use App\Models\User;
use Database\Seeders\CategorySeeder;
use Database\Seeders\MenuItemSeeder;
use Database\Seeders\PageSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\TagSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Livewire\Livewire;
use Tests\TestCase;

class DynamicMenuTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Cache::flush();

        $this->seed([
            RoleSeeder::class,
            CategorySeeder::class,
            TagSeeder::class,
            PageSeeder::class,
            MenuItemSeeder::class,
        ]);
    }

    public function test_menu_item_policy_is_admin_only(): void
    {
        $admin = User::factory()->create()->assignRole('admin');
        $editor = User::factory()->create()->assignRole('editor');
        $reporter = User::factory()->create()->assignRole('reporter');
        $item = MenuItem::firstOrFail();

        $this->assertTrue($admin->can('viewAny', MenuItem::class));
        $this->assertTrue($admin->can('create', MenuItem::class));
        $this->assertTrue($admin->can('deleteAny', MenuItem::class));
        $this->assertTrue($admin->can('view', $item));
        $this->assertTrue($admin->can('update', $item));
        $this->assertTrue($admin->can('delete', $item));

        foreach (['viewAny', 'create', 'deleteAny'] as $ability) {
            $this->assertFalse($editor->can($ability, MenuItem::class));
            $this->assertFalse($reporter->can($ability, MenuItem::class));
        }

        foreach (['view', 'update', 'delete'] as $ability) {
            $this->assertFalse($editor->can($ability, $item));
            $this->assertFalse($reporter->can($ability, $item));
        }
    }

    public function test_filament_menu_item_resource_enforces_admin_only_access(): void
    {
        $admin = User::factory()->create()->assignRole('admin');
        $editor = User::factory()->create()->assignRole('editor');
        $reporter = User::factory()->create()->assignRole('reporter');

        $this->actingAs($admin);
        Livewire::test(ListMenuItems::class)->assertSuccessful();

        $this->actingAs($editor);
        Livewire::test(ListMenuItems::class)->assertForbidden();

        $this->actingAs($reporter);
        Livewire::test(ListMenuItems::class)->assertForbidden();
    }

    public function test_custom_url_rejects_xss_and_open_redirect_payloads(): void
    {
        $rejected = [
            'javascript:alert(1)',
            'data:text/html,<script>alert(1)</script>',
            'vbscript:msgbox(1)',
            '//evil.com/phish',
            'ftp://evil.com/file',
            'evil.com',
            "java\tscript:alert(1)",
        ];

        foreach ($rejected as $url) {
            $this->assertFalse(MenuItem::isValidCustomUrl($url), "Expected rejection: {$url}");
        }

        $accepted = ['https://example.com/path', 'http://example.com', '/about', '/category/news/'];

        foreach ($accepted as $url) {
            $this->assertTrue(MenuItem::isValidCustomUrl($url), "Expected acceptance: {$url}");
        }

        $this->expectException(ValidationException::class);

        MenuItem::create([
            'location' => 'footer',
            'label' => 'XSS Link',
            'type' => 'custom',
            'custom_url' => 'javascript:alert(1)',
        ]);
    }

    public function test_custom_type_requires_valid_custom_url(): void
    {
        $this->expectException(ValidationException::class);

        MenuItem::create([
            'location' => 'footer',
            'label' => 'No URL',
            'type' => 'custom',
        ]);
    }

    public function test_hierarchy_guard_rejects_self_parent_cross_location_and_depth_three(): void
    {
        $parent = MenuItem::where('location', 'header')->whereNull('parent_id')->firstOrFail();
        $child = MenuItem::where('parent_id', $parent->id)->firstOrFail();
        $otherLocation = MenuItem::where('location', 'footer')->whereNull('parent_id')->firstOrFail();

        // Self-parent
        try {
            $parent->parent_id = $parent->id;
            $parent->save();
            $this->fail('Self-parent was not rejected.');
        } catch (ValidationException) {
        }
        $this->assertNull($parent->refresh()->parent_id);

        // Cross-location parent
        try {
            $child->parent_id = $otherLocation->id;
            $child->save();
            $this->fail('Cross-location parent was not rejected.');
        } catch (ValidationException) {
        }
        $this->assertEquals($parent->id, $child->refresh()->parent_id);

        // Depth-3: child of a child
        $grandchild = new MenuItem([
            'location' => 'header',
            'label' => 'Grandchild',
            'type' => 'custom',
            'custom_url' => '/deep/',
            'parent_id' => $child->id,
        ]);

        try {
            $grandchild->save();
            $this->fail('Depth-3 nesting was not rejected.');
        } catch (ValidationException) {
        }
        $this->assertFalse($grandchild->exists);

        // Reparenting an item that already has children
        $newParent = MenuItem::where('location', 'header')->whereNull('parent_id')
            ->where('id', '!=', $parent->id)->firstOrFail();

        try {
            $parent->parent_id = $newParent->id;
            $parent->save();
            $this->fail('Reparenting item with children was not rejected.');
        } catch (ValidationException) {
        }
        $this->assertNull($parent->refresh()->parent_id);
    }

    public function test_menu_item_seeder_is_idempotent(): void
    {
        $count = MenuItem::count();
        $this->assertGreaterThan(0, $count);

        $this->seed(MenuItemSeeder::class);
        $this->seed(MenuItemSeeder::class);

        $this->assertSame($count, MenuItem::count());
    }

    public function test_navigation_endpoint_returns_db_backed_menus(): void
    {
        // Extra fixtures: inactive item, unresolved item, nested header child.
        $category = Category::whereNull('parent_id')->firstOrFail();
        $childCategory = Category::where('parent_id', $category->id)->firstOrFail();

        MenuItem::create([
            'location' => 'header',
            'label' => 'Inactive Item',
            'type' => 'custom',
            'custom_url' => '/hidden/',
            'is_active' => false,
            'sort_order' => 999,
        ]);

        MenuItem::create([
            'location' => 'header',
            'label' => 'Broken Category',
            'type' => 'category',
            'category_id' => null,
            'sort_order' => 998,
        ]);

        MenuItem::create([
            'location' => 'header',
            'label' => 'Extra Child',
            'type' => 'category',
            'category_id' => $childCategory->id,
            'parent_id' => MenuItem::where('location', 'header')->where('category_id', $category->id)->firstOrFail()->id,
            'sort_order' => 500,
        ]);

        $response = $this->getJson('/api/v1/navigation');

        $response->assertOk();

        $data = $response->json('data');

        // Legacy keys tetap ada.
        $this->assertArrayHasKey('header_categories', $data);
        $this->assertArrayHasKey('region_tags', $data);
        $this->assertCount(6, $data['header_categories']);
        $this->assertNotEmpty($data['region_tags']);

        // DB-backed links.
        $this->assertCount(4, $data['ecosystem_links']);
        $this->assertSame('https://lampuung.com/', $data['ecosystem_links'][0]['url']);

        $this->assertSame('https://www.instagram.com/lampunggehnews/', $data['social_links']['instagram']);
        $this->assertSame('https://facebook.com/lampunggeh', $data['social_links']['facebook']);
        $this->assertSame('https://twitter.com/lampunggehh', $data['social_links']['x']);

        // header_menus: pohon 2 level, node lengkap.
        $this->assertNotEmpty($data['header_menus']);
        $newsNode = collect($data['header_menus'])->firstWhere('label', 'News');
        $this->assertNotNull($newsNode);
        $this->assertSame('/category/news/', $newsNode['url']);
        $this->assertArrayHasKey('open_in_new_tab', $newsNode);
        $this->assertArrayHasKey('icon', $newsNode);
        $this->assertArrayHasKey('children', $newsNode);
        $this->assertNotEmpty($newsNode['children']);
        $this->assertSame([], $newsNode['children'][0]['children']);

        $extraChild = collect($data['header_menus'])->flatMap->children->firstWhere('label', 'Extra Child');
        $this->assertNotNull($extraChild);
        $this->assertStringContainsString('/category/', $extraChild['url']);

        // Item non-aktif & unresolved tidak muncul.
        $labels = collect($data['header_menus'])->pluck('label')->all();
        $this->assertNotContains('Inactive Item', $labels);
        $this->assertNotContains('Broken Category', $labels);

        // footer_menus dari DB.
        $this->assertNotEmpty($data['footer_menus']);
        $pedoman = collect($data['footer_menus'])->firstWhere('label', 'Pedoman Media Siber');
        $this->assertSame('/pedoman-media/', $pedoman['url']);
    }

    public function test_navigation_endpoint_has_no_n_plus_one_queries(): void
    {
        Cache::flush();

        DB::flushQueryLog();
        DB::enableQueryLog();

        $this->getJson('/api/v1/navigation')->assertOk();

        $queries = DB::getQueryLog();
        DB::disableQueryLog();

        // Query tetap bounded berapapun jumlah menu_items (eager loaded).
        $this->assertLessThan(40, count($queries), 'Terdeteksi kemungkinan N+1: '.count($queries).' queries.');
    }

    public function test_menu_item_observer_flushes_navigation_cache_on_save_and_delete(): void
    {
        Cache::put('api:v1:navigation', ['cached' => true]);

        $item = MenuItem::where('location', 'footer')->firstOrFail();
        $item->label = 'Kontak Kami';
        $item->save();

        $this->assertNull(Cache::get('api:v1:navigation'));

        Cache::put('api:v1:navigation', ['cached' => true]);

        $item->delete();

        $this->assertNull(Cache::get('api:v1:navigation'));
    }
}
