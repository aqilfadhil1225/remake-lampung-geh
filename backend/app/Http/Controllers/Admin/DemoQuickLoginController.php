<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Support\DemoAuth;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;

class DemoQuickLoginController extends Controller
{
    /**
     * One-click demo login for the admin panel.
     *
     * Fail-closed: returns 404 unless DemoAuth::isEnabled() is true
     * (non-production environment AND DEMO_QUICK_LOGIN=true).
     */
    public function store(Request $request): RedirectResponse
    {
        abort_unless(DemoAuth::isEnabled(), 404);

        $validated = $request->validate([
            'role' => ['required', 'string', 'in:'.implode(',', DemoAuth::ROLES)],
        ]);

        $user = DemoAuth::accountFor($validated['role']);

        abort_if($user === null, 404);

        Auth::login($user);
        $request->session()->regenerate();

        Log::info('demo.quick_login', [
            'actor_id' => $user->id,
            'role' => $validated['role'],
            'ip' => $request->ip(),
        ]);

        return redirect('/admin');
    }
}
