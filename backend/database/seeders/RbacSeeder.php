<?php

namespace Database\Seeders;

use App\Enums\StaffRole;
use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Seeder;

class RbacSeeder extends Seeder
{
    public function run(): void
    {
        $all = [];
        foreach (StaffRole::cases() as $role) {
            foreach ($role->permissions() as $slug) {
                $all[$slug] = true;
            }
        }

        foreach (array_keys($all) as $slug) {
            Permission::query()->updateOrCreate(
                ['slug' => $slug],
                ['name' => str_replace(['.', '_'], ' ', ucfirst($slug)), 'group' => explode('.', $slug)[0]],
            );
        }

        $ranks = ['admin' => 10, 'manager' => 20, 'support' => 50];
        foreach (StaffRole::cases() as $staffRole) {
            $role = Role::query()->updateOrCreate(
                ['slug' => $staffRole->value],
                [
                    'name' => match ($staffRole) {
                        StaffRole::Admin => 'Administrator',
                        StaffRole::Manager => 'Operations Manager',
                        StaffRole::Support => 'Support Agent',
                    },
                    'guard_name' => 'web',
                    'is_system' => true,
                    'hierarchy_rank' => $ranks[$staffRole->value] ?? 100,
                ],
            );

            $permIds = Permission::query()->whereIn('slug', $staffRole->permissions())->pluck('id');
            $role->permissions()->sync($permIds);
        }

        $adminRole = Role::query()->where('slug', 'admin')->first();
        $adminUser = User::query()->where('email', 'admin@shopmind.local')->first();
        if ($adminUser && $adminRole) {
            $adminUser->roles()->syncWithoutDetaching([$adminRole->id]);
        }
    }
}
