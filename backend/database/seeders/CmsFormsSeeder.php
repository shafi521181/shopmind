<?php

namespace Database\Seeders;

use App\Models\User;
use App\Services\Cms\CmsFormService;
use Illuminate\Database\Seeder;

class CmsFormsSeeder extends Seeder
{
    public function run(): void
    {
        $forms = app(CmsFormService::class);
        $actor = User::query()->where('staff_role', 'admin')->first()
            ?? User::query()->whereNotNull('staff_role')->first();
        if (! $actor) {
            return;
        }

        $forms->upsertDefinition([
            'key' => 'newsletter',
            'name' => 'Newsletter',
            'locale' => 'en',
            'is_enabled' => true,
            'fields' => [
                ['name' => 'email', 'type' => 'email', 'required' => true],
            ],
            'settings' => ['honeypot_field' => 'website'],
        ], $actor);

        $forms->upsertDefinition([
            'key' => 'corporate_rfq',
            'name' => 'Corporate RFQ',
            'locale' => 'en',
            'is_enabled' => true,
            'fields' => [
                ['name' => 'company_name', 'type' => 'text', 'required' => true],
                ['name' => 'contact_name', 'type' => 'text', 'required' => true],
                ['name' => 'email', 'type' => 'email', 'required' => true],
                ['name' => 'phone', 'type' => 'text', 'required' => true],
                ['name' => 'quantity', 'type' => 'number', 'required' => true],
                ['name' => 'product_notes', 'type' => 'textarea', 'required' => true],
                ['name' => 'attachment_name', 'type' => 'text', 'required' => false],
            ],
            'settings' => ['honeypot_field' => 'website'],
        ], $actor);

        $forms->upsertDefinition([
            'key' => 'contact',
            'name' => 'Contact Support',
            'locale' => 'en',
            'is_enabled' => true,
            'fields' => [
                ['name' => 'email', 'type' => 'email', 'required' => true],
                ['name' => 'message', 'type' => 'textarea', 'required' => true],
            ],
            'settings' => ['honeypot_field' => 'website'],
        ], $actor);

        $this->command?->info('Seeded CMS form definitions (newsletter, corporate_rfq, contact)');
    }
}
