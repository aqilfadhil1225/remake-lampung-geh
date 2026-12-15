<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Support\DemoAuth;
use Filament\Facades\Filament;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class DemoQuickLoginController extends Controller
{
    /**
     * One-click demo login for the admin panel.
     *
     * Fail-closed: returns 404 unless DemoAuth::isEnabled() is true
     * (local/testing environment AND DEMO_QUICK_LOGIN=true).
     */
    public function store(Request $request): RedirectResponse
    {
        abort_unless(DemoAuth::isEnabled(), 404);

        $validated = $request->validate([
            'role' => ['required', 'string', 'in:'.implode(',', DemoAuth::ROLES)],
        ]);

        $user = DemoAuth::accountFor($validated['role']);

        if ($user === null) {
            return redirect('/admin/login')->withErrors([
                'demo_login' => "Akun demo untuk role '{$validated['role']}' belum tersedia. Jalankan seeder terlebih dahulu (php artisan db:seed --class=DevSampleSeeder).",
            ]);
        }

        Filament::auth()->login($user);
        $request->session()->regenerate();

        Log::info('demo.quick_login', [
            'actor_id' => $user->id,
            'role' => $validated['role'],
            'ip' => $request->ip(),
        ]);

        return redirect('/admin');
    }
}
