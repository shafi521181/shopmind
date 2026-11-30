<?php

namespace Database\Seeders;

use App\Models\FeatureFlag;
use App\Models\Setting;
use Illuminate\Database\Seeder;

class SettingsSeeder extends Seeder
{
    public function run(): void
    {
        Setting::query()->updateOrCreate(
            ['group' => 'store', 'key' => 'default_currency'],
            ['value' => ['code' => 'BDT', 'fraction_digits' => 2]],
        );

        Setting::query()->updateOrCreate(
            ['group' => 'store', 'key' => 'timezone'],
            ['value' => ['tz' => 'Asia/Dhaka']],
        );

        $flags = [
            'auth.mobile_otp' => false,
            'auth.social_login' => false,
            'commerce.guest_checkout' => true,
            'ai.assistant' => true,
            'loyalty.enabled' => false,
            'pos.enabled' => false,
        ];

        foreach ($flags as $key => $enabled) {
            FeatureFlag::query()->updateOrCreate(
                ['key' => $key],
                [
                    'enabled' => $enabled,
                    'description' => 'Development feature flag (fictional defaults).',
                ],
            );
        }
    }
}
