<?php

namespace App\Policies;

use App\Models\Advertisement;
use App\Models\User;

class AdvertisementPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasAnyRole(['admin', 'editor']);
    }

    public function view(User $user, Advertisement $advertisement): bool
    {
        return $user->hasAnyRole(['admin', 'editor']);
    }

    public function create(User $user): bool
    {
        return $user->hasAnyRole(['admin', 'editor']);
    }

    public function update(User $user, Advertisement $advertisement): bool
    {
        return $user->hasAnyRole(['admin', 'editor']);
    }

    public function delete(User $user, Advertisement $advertisement): bool
    {
        return $user->hasAnyRole(['admin', 'editor']);
    }

    public function deleteAny(User $user): bool
    {
        return $user->hasAnyRole(['admin', 'editor']);
    }
}
