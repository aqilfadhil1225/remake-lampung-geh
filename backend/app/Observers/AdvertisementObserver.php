<?php

namespace App\Observers;

use App\Models\Advertisement;
use App\Observers\Concerns\HandlesPublicRevalidation;
use Illuminate\Support\Facades\Cache;

class AdvertisementObserver
{
    use HandlesPublicRevalidation;

    public function saved(Advertisement $advertisement): void
    {
        $this->flushAds();
    }

    public function deleted(Advertisement $advertisement): void
    {
        $this->flushAds();
    }

    private function flushAds(): void
    {
        Cache::forget('api:v1:ads');
        $this->dispatchNextRevalidation('advertisement.updated', ['/'], ['ads']);
    }
}
