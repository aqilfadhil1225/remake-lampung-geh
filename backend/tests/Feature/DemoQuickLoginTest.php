<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Log;
use Tests\TestCase;

class DemoQuickLoginTest extends TestCase
{
    use RefreshDatabase;

    private function makeUserWithRole(string $role): User
    {
        $user = User::factory()->create(['is_active' => true]);
        $user->assignRole($role);

        return $user;
    }

    public function test_demo_login_works_when_enabled_outside_production(): void
    {
        $this->seed(RoleSeeder::class);
        config(['app.demo_quick_login' => true]);

        $admin = $this->makeUserWithRole('admin');

        Log::spy();

        // Start a session first so we can verify it is regenerated on login.
        $this->get('/admin/login');
        $sessionIdBefore = session()->getId();

        $response = $this->post('/admin/demo-login', ['role' => 'admin']);

        $response->assertRedirect('/admin');
        $this->assertAuthenticatedAs($admin);

        // Session harus di-regenerate setelah login.
        $this->assertNotSame($sessionIdBefore, session()->getId());

        Log::shouldHaveReceived('info')
            ->with('demo.quick_login', \Mockery::on(
                fn (array $context): bool => ($context['actor_id'] ?? null) === $admin->id
                    && ($context['role'] ?? null) === 'admin'
                    && array_key_exists('ip', $context)
                    && ! array_key_exists('password', $context)
            ))
            ->once();
    }

    public function test_demo_login_supports_editor_and_reporter_roles(): void
    {
        $this->seed(RoleSeeder::class);
        config(['app.demo_quick_login' => true]);

        $editor = $this->makeUserWithRole('editor');
        $reporter = $this->makeUserWithRole('reporter');

        $this->post('/admin/demo-login', ['role' => 'editor'])
            ->assertRedirect('/admin');
        $this->assertAuthenticatedAs($editor);

        auth()->logout();

        $this->post('/admin/demo-login', ['role' => 'reporter'])
            ->assertRedirect('/admin');
        $this->assertAuthenticatedAs($reporter);
    }

    public function test_demo_login_returns_404_when_disabled(): void
    {
        $this->seed(RoleSeeder::class);
        config(['app.demo_quick_login' => false]);

        $this->makeUserWithRole('admin');

        $this->post('/admin/demo-login', ['role' => 'admin'])
            ->assertNotFound();

        $this->assertGuest();
    }

    public function test_demo_login_returns_404_in_production_even_when_flag_enabled(): void
    {
        $this->seed(RoleSeeder::class);
        config(['app.demo_quick_login' => true]);

        $this->makeUserWithRole('admin');

        // Simulate production environment — DemoAuth must fail closed.
        $this->app['env'] = 'production';

        // runningUnitTests() menjadi false saat env=production, jadi CSRF
        // middleware aktif kembali — nonaktifkan hanya untuk request ini.
        $this->withoutMiddleware(\Illuminate\Foundation\Http\Middleware\ValidateCsrfToken::class);

        $this->post('/admin/demo-login', ['role' => 'admin'])
            ->assertNotFound();

        $this->assertGuest();
    }

    public function test_demo_login_rejects_invalid_role(): void
    {
        $this->seed(RoleSeeder::class);
        config(['app.demo_quick_login' => true]);

        $this->makeUserWithRole('admin');

        $this->post('/admin/demo-login', ['role' => 'superadmin'])
            ->assertSessionHasErrors('role');

        $this->assertGuest();
    }

    public function test_login_page_shows_demo_buttons_only_when_enabled(): void
    {
        $this->seed(RoleSeeder::class);
        $this->makeUserWithRole('admin');

        config(['app.demo_quick_login' => false]);
        $this->get('/admin/login')
            ->assertDontSee('demo-login-buttons')
            ->assertDontSee('Login sebagai Admin');

        config(['app.demo_quick_login' => true]);
        $this->get('/admin/login')
            ->assertSee('demo-login-buttons')
            ->assertSee('Login sebagai Admin')
            ->assertSee('Login sebagai Editor')
            ->assertSee('Login sebagai Reporter');
    }

    public function test_login_page_hides_demo_buttons_outside_local_or_testing(): void
    {
        $this->seed(RoleSeeder::class);
        $this->makeUserWithRole('admin');
        config(['app.demo_quick_login' => true]);

        $this->app['env'] = 'production';
        $this->get('/admin/login')->assertDontSee('demo-login-buttons');

        $this->app['env'] = 'staging';
        $this->get('/admin/login')->assertDontSee('demo-login-buttons');
    }

    public function test_demo_login_returns_friendly_error_when_seeded_account_missing(): void
    {
        $this->seed(RoleSeeder::class);
        config(['app.demo_quick_login' => true]);

        $response = $this->post('/admin/demo-login', ['role' => 'admin']);

        $response->assertRedirect('/admin/login');
        $response->assertSessionHasErrors('demo_login');
        $this->assertGuest();
    }
}
