<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class UserSeeder extends Seeder
{
    /**
     * Seed akun pengguna panel CMS (admin, editor, reporter).
     */
    public function run(): void
    {
        $password = (string) env('DEV_SAMPLE_PASSWORD', '');

        if ($password === '') {
            if (app()->isProduction()) {
                throw new \RuntimeException('DEV_SAMPLE_PASSWORD belum diset di environment production.');
            }

            $password = 'LampungGeh!2026';
        }

        $accounts = [
            [
                'email' => 'admin@lampunggehnews.local',
                'name' => 'Dev Admin',
                'username' => 'dev_admin',
                'role' => 'admin',
            ],
            [
                'email' => 'editor@lampunggehnews.local',
                'name' => 'Dev Editor',
                'username' => 'dev_editor',
                'role' => 'editor',
            ],
            [
                'email' => 'reporter@lampunggehnews.local',
                'name' => 'Dev Reporter',
                'username' => 'dev_reporter',
                'role' => 'reporter',
            ],
        ];

        foreach ($accounts as $account) {
            $user = User::updateOrCreate(
                ['email' => $account['email']],
                [
                    'name' => $account['name'],
                    'username' => $account['username'],
                    'bio' => null,
                    'avatar_path' => null,
                    'is_active' => true,
                    'email_verified_at' => now(),
                    'password' => Hash::make($password),
                ],
            );

            $user->syncRoles([$account['role']]);
        }
    }
}
