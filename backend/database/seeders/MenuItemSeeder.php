<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\MenuItem;
use App\Models\Page;
use Illuminate\Database\Seeder;

class MenuItemSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $this->seedHeader();
        $this->seedEcosystem();
        $this->seedFooter();
        $this->seedSocial();
    }

    private function seedHeader(): void
    {
        $parents = Category::query()
            ->whereNull('parent_id')
            ->with(['children' => fn ($query) => $query->orderBy('sort_order')])
            ->orderBy('sort_order')
            ->get();

        foreach ($parents as $parent) {
            $parentItem = MenuItem::updateOrCreate(
                ['location' => 'header', 'label' => $parent->name],
                [
                    'type' => 'category',
                    'category_id' => $parent->id,
                    'parent_id' => null,
                    'sort_order' => $parent->sort_order,
                    'is_active' => true,
                ],
            );

            foreach ($parent->children as $child) {
                MenuItem::updateOrCreate(
                    ['location' => 'header', 'label' => $child->name],
                    [
                        'type' => 'category',
                        'category_id' => $child->id,
                        'parent_id' => $parentItem->id,
                        'sort_order' => $child->sort_order,
                        'is_active' => true,
                    ],
                );
            }
        }
    }

    private function seedEcosystem(): void
    {
        $links = [
            ['label' => 'Web Lampung Geh', 'url' => 'https://lampuung.com/', 'sort_order' => 0],
            ['label' => 'Lowongan Lampung', 'url' => 'http://lowonganlampung.co.id/', 'sort_order' => 1],
            ['label' => 'Store', 'url' => 'https://shopee.co.id/lampunggehcatalog', 'sort_order' => 2],
            ['label' => 'Join', 'url' => 'http://lampuung.com/join', 'sort_order' => 3],
        ];

        foreach ($links as $link) {
            MenuItem::updateOrCreate(
                ['location' => 'ecosystem', 'label' => $link['label']],
                [
                    'type' => 'custom',
                    'custom_url' => $link['url'],
                    'open_in_new_tab' => true,
                    'sort_order' => $link['sort_order'],
                    'is_active' => true,
                ],
            );
        }
    }

    private function seedFooter(): void
    {
        $pedoman = Page::where('slug', 'pedoman-media')->first();
        $about = Page::where('slug', 'about')->first();

        $items = [
            [
                'label' => 'Pedoman Media Siber',
                'type' => 'page',
                'page_id' => $pedoman?->id,
                'custom_url' => null,
                'sort_order' => 0,
            ],
            [
                'label' => 'Tentang Kami',
                'type' => 'page',
                'page_id' => $about?->id,
                'custom_url' => null,
                'sort_order' => 1,
            ],
            [
                'label' => 'Kontak',
                'type' => 'custom',
                'page_id' => null,
                'custom_url' => '/kontak/',
                'sort_order' => 2,
            ],
            [
                'label' => 'Redaksi',
                'type' => 'custom',
                'page_id' => null,
                'custom_url' => 'https://lampuung.com/redaksi',
                'sort_order' => 3,
            ],
        ];

        foreach ($items as $item) {
            MenuItem::updateOrCreate(
                ['location' => 'footer', 'label' => $item['label']],
                [
                    'type' => $item['type'],
                    'page_id' => $item['page_id'],
                    'custom_url' => $item['custom_url'],
                    'open_in_new_tab' => $item['custom_url'] !== null && str_starts_with($item['custom_url'], 'http'),
                    'sort_order' => $item['sort_order'],
                    'is_active' => true,
                ],
            );
        }
    }

    private function seedSocial(): void
    {
        $links = [
            ['label' => 'Instagram', 'icon' => 'instagram', 'url' => 'https://www.instagram.com/lampunggehnews/', 'sort_order' => 0],
            ['label' => 'Facebook', 'icon' => 'facebook', 'url' => 'https://facebook.com/lampunggeh', 'sort_order' => 1],
            ['label' => 'X', 'icon' => 'x', 'url' => 'https://twitter.com/lampunggehh', 'sort_order' => 2],
        ];

        foreach ($links as $link) {
            MenuItem::updateOrCreate(
                ['location' => 'social', 'label' => $link['label']],
                [
                    'type' => 'custom',
                    'custom_url' => $link['url'],
                    'icon' => $link['icon'],
                    'open_in_new_tab' => true,
                    'sort_order' => $link['sort_order'],
                    'is_active' => true,
                ],
            );
        }
    }
}
