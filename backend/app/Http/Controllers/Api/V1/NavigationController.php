<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller as BaseController;
use App\Http\Resources\V1\CategoryNodeResource;
use App\Http\Resources\V1\TagResource;
use App\Models\Category;
use App\Models\MenuItem;
use App\Models\Tag;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;

class NavigationController extends BaseController
{
    /**
     * Ambil menu header, tag daerah, tautan ekosistem, dan media sosial.
     */
    public function __invoke(): JsonResponse
    {
        $payload = Cache::remember('api:v1:navigation', now()->addMinutes(5), function (): array {
            $menuItems = $this->activeMenuItems();

            $raw = [
                'header_categories' => $this->headerCategories(),
                'region_tags' => $this->regionTags(),
                'ecosystem_links' => $this->ecosystemLinks($menuItems),
                'social_links' => $this->socialLinks($menuItems),
                'header_menus' => $this->menuTree($menuItems, 'header'),
                'footer_menus' => $this->menuTree($menuItems, 'footer'),
            ];

            /** @var array<string, mixed> */
            return json_decode((string) json_encode($raw), true);
        });

        return response()->json(['data' => $payload]);
    }

    /**
     * Semua item menu aktif dengan relasi yang dibutuhkan resolvedUrl().
     *
     * @return Collection<int, MenuItem>
     */
    private function activeMenuItems(): Collection
    {
        return MenuItem::query()
            ->where('is_active', true)
            ->with([
                'category.parent',
                'tag',
                'page',
                'children.category.parent',
                'children.tag',
                'children.page',
            ])
            ->orderBy('sort_order')
            ->get();
    }

    /**
     * 6 kategori induk beserta children.
     *
     * @return AnonymousResourceCollection
     */
    private function headerCategories()
    {
        $publishedCount = fn ($query) => $query
            ->where('status', 'published')
            ->whereNotNull('published_at');

        $categories = Category::query()
            ->whereNull('parent_id')
            ->with(['parent'])
            ->with(['children' => function ($query) use ($publishedCount): void {
                $query->orderBy('sort_order')
                    ->with(['parent', 'children'])
                    ->withCount(['articles as published_articles_count' => $publishedCount]);
            }])
            ->withCount(['articles as published_articles_count' => $publishedCount])
            ->orderBy('sort_order')
            ->get();

        return CategoryNodeResource::collection($categories);
    }

    /**
     * 15 tag daerah Lampung.
     *
     * @return AnonymousResourceCollection
     */
    private function regionTags()
    {
        $tags = Tag::query()
            ->where('type', 'region')
            ->orderBy('name')
            ->limit(15)
            ->get();

        return TagResource::collection($tags);
    }

    /**
     * Tautan ekosistem Lampung Geh dari menu_items lokasi ecosystem.
     *
     * @param  Collection<int, MenuItem>  $menuItems
     * @return array<int, array{label: string, url: string}>
     */
    private function ecosystemLinks(Collection $menuItems): array
    {
        $links = [];

        foreach ($this->topLevelItems($menuItems, 'ecosystem') as $item) {
            $url = $item->resolvedUrl();

            if ($url !== null) {
                $links[] = ['label' => $item->label, 'url' => $url];
            }
        }

        return $links;
    }

    /**
     * Tautan media sosial dari menu_items lokasi social, dikey-kan icon/label.
     *
     * @param  Collection<int, MenuItem>  $menuItems
     * @return array<string, string>
     */
    private function socialLinks(Collection $menuItems): array
    {
        $links = [];

        foreach ($this->topLevelItems($menuItems, 'social') as $item) {
            $url = $item->resolvedUrl();

            if ($url === null) {
                continue;
            }

            $links[$item->icon ?? Str::lower($item->label)] = $url;
        }

        return $links;
    }

    /**
     * Pohon menu 2 level untuk lokasi header/footer.
     *
     * @param  Collection<int, MenuItem>  $menuItems
     * @return array<int, array{id: int, label: string, url: string, open_in_new_tab: bool, icon: ?string, children: array<int, array<string, mixed>>}>
     */
    private function menuTree(Collection $menuItems, string $location): array
    {
        $nodes = [];

        foreach ($this->topLevelItems($menuItems, $location) as $item) {
            $url = $item->resolvedUrl();

            if ($url === null) {
                continue;
            }

            $nodes[] = [
                'id' => $item->id,
                'label' => $item->label,
                'url' => $url,
                'open_in_new_tab' => (bool) $item->open_in_new_tab,
                'icon' => $item->icon,
                'children' => $this->childNodes($item),
            ];
        }

        return $nodes;
    }

    /**
     * @param  Collection<int, MenuItem>  $menuItems
     * @return Collection<int, MenuItem>
     */
    private function topLevelItems(Collection $menuItems, string $location): Collection
    {
        return $menuItems
            ->where('location', $location)
            ->whereNull('parent_id')
            ->values();
    }

    /**
     * @return array<int, array{id: int, label: string, url: string, open_in_new_tab: bool, icon: ?string, children: array}>
     */
    private function childNodes(MenuItem $item): array
    {
        $nodes = [];

        foreach ($item->children as $child) {
            if (! $child->is_active) {
                continue;
            }

            $url = $child->resolvedUrl();

            if ($url === null) {
                continue;
            }

            $nodes[] = [
                'id' => $child->id,
                'label' => $child->label,
                'url' => $url,
                'open_in_new_tab' => (bool) $child->open_in_new_tab,
                'icon' => $child->icon,
                'children' => [],
            ];
        }

        return $nodes;
    }
}
