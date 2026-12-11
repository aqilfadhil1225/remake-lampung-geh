<?php

namespace App\Support;

use App\Models\User;
use Illuminate\Database\Eloquent\Collection;

class DemoAuth
{
    /**
     * Roles that may be used for demo quick-login.
     *
     * @var array<int, string>
     */
    public const ROLES = ['admin', 'editor', 'reporter'];

    /**
     * Fail-closed 2-layer gate: demo login is only available in local/testing
     * environments AND when explicitly enabled via DEMO_QUICK_LOGIN=true.
     */
    public static function isEnabled(): bool
    {
        return app()->environment(['local', 'testing']) && config('app.demo_quick_login') === true;
    }

    /**
     * Active demo accounts grouped by role (first active user per role).
     *
     * @return array<string, User>
     */
    public static function accounts(): array
    {
        /** @var Collection<int, User> $users */
        $users = User::query()
            ->where('is_active', true)
            ->whereHas('roles', fn ($query) => $query->whereIn('name', self::ROLES))
            ->with('roles')
            ->get();

        $accounts = [];

        foreach (self::ROLES as $role) {
            $user = $users->first(
                fn (User $user): bool => $user->hasRole($role)
            );

            if ($user !== null) {
                $accounts[$role] = $user;
            }
        }

        return $accounts;
    }

    /**
     * Resolve the demo account for a given role, or null when unavailable.
     */
    public static function accountFor(string $role): ?User
    {
        return self::accounts()[$role] ?? null;
    }
}
