<?php

namespace Database\Seeders;

use App\Models\Address;
use App\Models\ConsentRecord;
use App\Models\CustomerProfile;
use App\Models\User;
use Illuminate\Database\Seeder;

class CustomerDemoSeeder extends Seeder
{
    public function run(): void
    {
        $customer = User::query()->where('email', 'customer@shopmind.local')->first();
        if (! $customer) {
            return;
        }

        CustomerProfile::query()->updateOrCreate(
            ['user_id' => $customer->id],
            [
                'display_name' => 'Demo Customer',
                'locale' => 'en',
                'preferred_currency' => 'BDT',
                'preferences' => ['newsletter' => false],
            ],
        );

        Address::query()->updateOrCreate(
            [
                'user_id' => $customer->id,
                'label' => 'home',
            ],
            [
                'name' => 'Demo Customer',
                'phone' => '01700000001',
                'line1' => '42 Fiction Lane',
                'line2' => 'Apartment 2B',
                'area' => 'Gulshan',
                'district' => 'Dhaka',
                'division' => 'Dhaka',
                'postal_code' => '1212',
                'country_code' => 'BD',
                'is_default_shipping' => true,
                'is_default_billing' => true,
            ],
        );

        ConsentRecord::query()->create([
            'user_id' => $customer->id,
            'purpose' => 'terms',
            'status' => 'granted',
            'source' => 'seed',
            'policy_version' => '2026-11-01',
            'captured_at' => now(),
        ]);
    }
}
