<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Filesystem\FilesystemAdapter;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Storage;

class Advertisement extends Model
{
    use HasFactory;

    public const SLOT_HOME_TOP = 'home_top';

    public const SLOT_HOME_MID = 'home_mid';

    public const SLOT_SIDEBAR = 'sidebar';

    public const SLOT_ARTICLE_BOTTOM = 'article_bottom';

    /**
     * @var array<string, string>
     */
    public const SLOT_OPTIONS = [
        self::SLOT_HOME_TOP => 'Banner Atas Beranda (970 × 120 px)',
        self::SLOT_HOME_MID => 'Banner Tengah Beranda (970 × 150 px)',
        self::SLOT_SIDEBAR => 'Sidebar (300 × 250 px)',
        self::SLOT_ARTICLE_BOTTOM => 'Bawah Detail Artikel (728 × 120 px)',
    ];

    /**
     * @var array<string, string>
     */
    public const SLOT_SIZE_HINTS = [
        self::SLOT_HOME_TOP => 'Rekomendasi ukuran: 970 × 120 px (atau 1200 × 150 px, rasio 8:1). Maksimal 2 MB (JPG/PNG/WebP).',
        self::SLOT_HOME_MID => 'Rekomendasi ukuran: 970 × 150 px (atau 1200 × 200 px, rasio 6:1). Maksimal 2 MB (JPG/PNG/WebP).',
        self::SLOT_SIDEBAR => 'Rekomendasi ukuran: 300 × 250 px (atau 336 × 280 px, rectangle). Maksimal 2 MB (JPG/PNG/WebP).',
        self::SLOT_ARTICLE_BOTTOM => 'Rekomendasi ukuran: 728 × 120 px (atau 970 × 150 px, rasio 6:1). Maksimal 2 MB (JPG/PNG/WebP).',
    ];

    protected $fillable = [
        'title',
        'slot',
        'image_path',
        'target_url',
        'alt_text',
        'is_active',
        'starts_at',
        'expires_at',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
            'starts_at' => 'datetime',
            'expires_at' => 'datetime',
            'sort_order' => 'integer',
        ];
    }

    /**
     * Scope iklan yang sedang aktif dan belum kedaluwarsa.
     */
    public function scopeActive(Builder $query, ?Carbon $at = null): Builder
    {
        $now = $at ?? now();

        return $query
            ->where('is_active', true)
            ->where(function (Builder $q) use ($now): void {
                $q->whereNull('starts_at')->orWhere('starts_at', '<=', $now);
            })
            ->where(function (Builder $q) use ($now): void {
                $q->whereNull('expires_at')->orWhere('expires_at', '>', $now);
            });
    }

    public function isCurrentlyActive(?Carbon $at = null): bool
    {
        $now = $at ?? now();

        if (! $this->is_active) {
            return false;
        }

        if ($this->starts_at !== null && $this->starts_at->gt($now)) {
            return false;
        }

        if ($this->expires_at !== null && $this->expires_at->lte($now)) {
            return false;
        }

        return true;
    }

    public function isExpired(?Carbon $at = null): bool
    {
        $now = $at ?? now();

        return $this->expires_at !== null && $this->expires_at->lte($now);
    }

    public function statusLabel(?Carbon $at = null): string
    {
        $now = $at ?? now();

        if (! $this->is_active) {
            return 'Nonaktif';
        }

        if ($this->isExpired($now)) {
            return 'Kedaluwarsa';
        }

        if ($this->starts_at !== null && $this->starts_at->gt($now)) {
            return 'Terjadwal';
        }

        return 'Aktif';
    }

    public function imageUrl(): string
    {
        $path = (string) $this->image_path;

        if ($path === '') {
            return '';
        }

        if (str_starts_with($path, 'http://') || str_starts_with($path, 'https://') || str_starts_with($path, '/')) {
            return $path;
        }

        /** @var FilesystemAdapter $disk */
        $disk = Storage::disk('public');

        return $disk->url($path);
    }

    public static function isValidTargetUrl(?string $url): bool
    {
        if ($url === null || trim($url) === '') {
            return true;
        }

        $trimmed = trim($url);

        if (str_starts_with($trimmed, '/') && ! str_starts_with($trimmed, '//')) {
            return true;
        }

        if (! filter_var($trimmed, FILTER_VALIDATE_URL)) {
            return false;
        }

        $scheme = strtolower((string) parse_url($trimmed, PHP_URL_SCHEME));

        return in_array($scheme, ['http', 'https'], true);
    }
}
