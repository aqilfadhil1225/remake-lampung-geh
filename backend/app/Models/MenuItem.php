<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Validation\ValidationException;

class MenuItem extends Model
{
    public const LOCATIONS = ['header', 'ecosystem', 'footer', 'social'];

    public const TYPES = ['category', 'tag', 'page', 'custom'];

    protected $fillable = [
        'location',
        'parent_id',
        'label',
        'type',
        'category_id',
        'tag_id',
        'page_id',
        'custom_url',
        'icon',
        'open_in_new_tab',
        'sort_order',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'open_in_new_tab' => 'boolean',
            'is_active' => 'boolean',
            'sort_order' => 'integer',
        ];
    }

    protected static function booted(): void
    {
        static::saving(function (MenuItem $item): void {
            $item->validateMenuItem();
        });
    }

    public function parent(): BelongsTo
    {
        return $this->belongsTo(MenuItem::class, 'parent_id');
    }

    public function children(): HasMany
    {
        return $this->hasMany(MenuItem::class, 'parent_id')->orderBy('sort_order');
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function tag(): BelongsTo
    {
        return $this->belongsTo(Tag::class);
    }

    public function page(): BelongsTo
    {
        return $this->belongsTo(Page::class);
    }

    public static function isValidCustomUrl(?string $url): bool
    {
        if (! is_string($url) || $url === '' || $url !== trim($url)) {
            return false;
        }

        if (preg_match('/[\x00-\x1F\x7F]/', $url) === 1) {
            return false;
        }

        if (str_starts_with($url, '//')) {
            return false;
        }

        if (preg_match('/^([a-zA-Z][a-zA-Z0-9+.-]*):/', $url, $matches) === 1) {
            return in_array(strtolower($matches[1]), ['http', 'https'], true);
        }

        return str_starts_with($url, '/');
    }

    public function resolvedUrl(): ?string
    {
        return match ($this->type) {
            'category' => $this->resolveCategoryUrl(),
            'tag' => $this->tag !== null ? '/tag/'.$this->tag->slug.'/' : null,
            'page' => $this->page !== null ? '/'.$this->page->slug.'/' : null,
            'custom' => self::isValidCustomUrl($this->custom_url) ? $this->custom_url : null,
            default => null,
        };
    }

    private function resolveCategoryUrl(): ?string
    {
        $category = $this->category;

        if ($category === null) {
            return null;
        }

        if ($category->parent !== null) {
            return '/category/'.$category->parent->slug.'/'.$category->slug.'/';
        }

        return '/category/'.$category->slug.'/';
    }

    private function validateMenuItem(): void
    {
        $errors = [];

        if (! in_array($this->location, self::LOCATIONS, true)) {
            $errors['location'] = 'Lokasi menu tidak valid.';
        }

        if (! in_array($this->type, self::TYPES, true)) {
            $errors['type'] = 'Tipe menu tidak valid.';
        }

        if ($this->type === 'custom') {
            if ($this->custom_url === null || $this->custom_url === '') {
                $errors['custom_url'] = 'URL kustom wajib diisi untuk tipe custom.';
            } elseif (! self::isValidCustomUrl($this->custom_url)) {
                $errors['custom_url'] = 'URL kustom tidak valid. Hanya http(s):// atau path relatif / yang diizinkan.';
            }
        }

        if ($this->parent_id !== null) {
            $this->validateParent($errors);
        }

        if ($errors !== []) {
            throw ValidationException::withMessages($errors);
        }
    }

    /**
     * @param  array<string, string>  $errors
     */
    private function validateParent(array &$errors): void
    {
        if ($this->id !== null && (int) $this->parent_id === (int) $this->id) {
            $errors['parent_id'] = 'Item menu tidak boleh menjadi induk dirinya sendiri.';

            return;
        }

        if ($this->exists && $this->children()->exists()) {
            $errors['parent_id'] = 'Item menu yang sudah memiliki anak tidak dapat dijadikan anak.';

            return;
        }

        $parent = MenuItem::query()->find($this->parent_id);

        if ($parent === null) {
            return;
        }

        if ($parent->location !== $this->location) {
            $errors['parent_id'] = 'Induk menu harus berada pada lokasi yang sama.';

            return;
        }

        if ($parent->parent_id !== null) {
            $errors['parent_id'] = 'Maksimal kedalaman menu adalah 2 level.';
        }
    }
}
