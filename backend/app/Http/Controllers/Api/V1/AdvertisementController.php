<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller as BaseController;
use App\Models\Advertisement;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

class AdvertisementController extends BaseController
{
    /**
     * Ambil daftar iklan yang sedang aktif dan belum kedaluwarsa.
     */
    public function __invoke(Request $request): JsonResponse
    {
        $slot = $request->query('slot');
        $slotFilter = is_string($slot) && array_key_exists($slot, Advertisement::SLOT_OPTIONS)
            ? $slot
            : null;

        /** @var array<int, array<string, mixed>> $cachedAds */
        $cachedAds = Cache::remember('api:v1:ads', now()->addMinute(), function (): array {
            return Advertisement::query()
                ->where('is_active', true)
                ->orderBy('sort_order')
                ->orderBy('id')
                ->get()
                ->map(fn (Advertisement $ad): array => [
                    'id' => $ad->id,
                    'title' => $ad->title,
                    'slot' => $ad->slot,
                    'image_url' => $ad->imageUrl(),
                    'target_url' => $ad->target_url,
                    'alt_text' => $ad->alt_text ?: $ad->title,
                    'starts_at' => $ad->starts_at?->toIso8601String(),
                    'expires_at' => $ad->expires_at?->toIso8601String(),
                    'sort_order' => $ad->sort_order,
                ])
                ->all();
        });

        $nowTimestamp = now()->getTimestamp();

        $activeAds = array_values(array_filter(
            $cachedAds,
            function (array $ad) use ($nowTimestamp, $slotFilter): bool {
                if ($slotFilter !== null && ($ad['slot'] ?? null) !== $slotFilter) {
                    return false;
                }

                if (is_string($ad['starts_at'] ?? null) && strtotime($ad['starts_at']) > $nowTimestamp) {
                    return false;
                }

                if (is_string($ad['expires_at'] ?? null) && strtotime($ad['expires_at']) <= $nowTimestamp) {
                    return false;
                }

                return true;
            }
        ));

        return response()->json([
            'data' => $activeAds,
        ]);
    }
}
