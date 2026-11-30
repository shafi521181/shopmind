<?php

namespace Database\Seeders;

use App\Enums\StaffRole;
use App\Enums\UserStatus;
use App\Enums\UserType;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        User::query()->updateOrCreate(
            ['email' => 'customer@shopmind.local'],
            [
                'type' => UserType::Customer,
                'status' => UserStatus::Active,
                'name' => 'Demo Customer',
                'password' => 'Password1',
                'email_verified_at' => now(),
                'session_version' => (string) Str::uuid(),
            ],
        );

        User::query()->updateOrCreate(
            ['email' => 'admin@shopmind.local'],
            [
                'type' => UserType::Staff,
                'status' => UserStatus::Active,
                'staff_role' => StaffRole::Admin,
                'name' => 'Demo Admin',
                'password' => 'Password1',
                'email_verified_at' => now(),
                'session_version' => (string) Str::uuid(),
            ],
        );

        $this->call([
            RbacSeeder::class,
            SettingsSeeder::class,
            CustomerDemoSeeder::class,
            CatalogSeeder::class,
            // CMS drafts only — never auto-publish
            CmsEditorialPagesSeeder::class,
            CmsHomepageSeeder::class,
            CmsShopEditorialSeeder::class,
            CmsNavigationMenusSeeder::class,
            CmsFormsSeeder::class,
            CmsGlobalSectionsSeeder::class,
        ]);
    }
}
