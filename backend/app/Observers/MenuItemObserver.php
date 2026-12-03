<?php

namespace App\Observers;

use App\Models\MenuItem;
use App\Observers\Concerns\HandlesPublicRevalidation;
use Illuminate\Support\Facades\Cache;

class MenuItemObserver
{
    use HandlesPublicRevalidation;

    public function saved(MenuItem $menuItem): void
    {
        $this->flushNavigation();
    }

    public function deleted(MenuItem $menuItem): void
    {
        $this->flushNavigation();
    }

    private function flushNavigation(): void
    {
        Cache::forget('api:v1:navigation');
        $this->dispatchNextRevalidation('navigation.updated', ['/'], ['navigation']);
    }
}
