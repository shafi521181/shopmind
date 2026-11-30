<?php

namespace Database\Seeders;

use App\Services\Testing\CommerceIsolationService;
use Illuminate\Database\Seeder;

/**
 * STAGING-DB-1 — synthetic disposable fixtures for isolated browser commerce.
 * Refuses to run unless CommerceIsolationService proves isolation.
 * Do not call against shared MySQL ("shopmind ai").
 */
class BrowserCommerceDisposableSeeder extends Seeder
{
    public function run(): void
    {
        app(CommerceIsolationService::class)->assertIsolatedForMutations();

        // Reuse existing demo seeders only after isolation gate passes.
        $this->call([
            RbacSeeder::class,
            SettingsSeeder::class,
            DatabaseSeeder::class,
        ]);

        $this->command?->info('BrowserCommerceDisposableSeeder completed on isolated database.');
    }
}
