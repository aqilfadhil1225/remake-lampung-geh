<?php

namespace App\Observers;

use App\Models\User;
use App\Support\SecurityAuditLogger;

class UserObserver
{
    public function updated(User $user): void
    {
        if ($user->wasChanged('is_active')) {
            SecurityAuditLogger::record('user.is_active_changed', [
                'user_id' => $user->id,
                'is_active' => (bool) $user->is_active,
            ]);
        }
    }
}
