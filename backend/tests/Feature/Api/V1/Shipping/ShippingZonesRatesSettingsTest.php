<?php

namespace Tests\Feature\Api\V1\Shipping;

use App\Enums\StaffRole;
use App\Exceptions\DomainException;
use App\Models\ShippingMethod;
use App\Models\ShippingZone;
use App\Models\ShippingZoneRate;
use App\Models\User;
use App\Services\Commerce\ShippingQuoteService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ShippingZonesRatesSettingsTest extends TestCase
{
    use RefreshDatabase;

    public function test_config_fallback_quotes_when_no_zones_configured(): void
    {
        $service = app(ShippingQuoteService::class);

        $dhaka = $service->quote('standard', ['division' => 'Dhaka', 'district' => 'Banani']);
        $this->assertSame(6000, $dhaka['amount_minor']);
        $this->assertSame('config', $dhaka['source']);

        $outside = $service->quote('standard', ['division' => 'Khulna', 'district' => 'Khulna']);
        $this->assertSame(8000, $outside['amount_minor']);

        try {
            $service->quote('express', ['division' => 'Khulna']);
            $this->fail('Express should remain Dhaka-only via config');
        } catch (DomainException $e) {
            $this->assertSame('shipping_ineligible', $e->errorCode());
        }
    }

    public function test_zone_rates_override_config_with_deterministic_district_match(): void
    {
        $division = ShippingZone::query()->create([
            'code' => 'dhaka-div',
            'name' => 'Dhaka Division',
            'match_type' => 'division',
            'match_value' => 'Dhaka',
            'priority' => 50,
            'enabled' => true,
        ]);
        ShippingZoneRate::query()->create([
            'shipping_zone_id' => $division->id,
            'method_code' => 'standard',
            'amount_minor' => 7000,
            'enabled' => true,
        ]);

        $district = ShippingZone::query()->create([
            'code' => 'banani',
            'name' => 'Banani',
            'match_type' => 'district',
            'match_value' => 'Banani',
            'priority' => 10,
            'enabled' => true,
        ]);
        ShippingZoneRate::query()->create([
            'shipping_zone_id' => $district->id,
            'method_code' => 'standard',
            'amount_minor' => 5500,
            'enabled' => true,
        ]);
        ShippingZoneRate::query()->create([
            'shipping_zone_id' => $district->id,
            'method_code' => 'express',
            'amount_minor' => 9900,
            'enabled' => true,
        ]);

        $service = app(ShippingQuoteService::class);
        $quote = $service->quote('standard', ['division' => 'Dhaka', 'district' => 'Banani']);
        $this->assertSame(5500, $quote['amount_minor']);
        $this->assertSame('banani', $quote['zone_code']);
        $this->assertSame('zone', $quote['source']);

        $divOnly = $service->quote('standard', ['division' => 'Dhaka', 'district' => 'Gulshan']);
        $this->assertSame(7000, $divOnly['amount_minor']);
        $this->assertSame('dhaka-div', $divOnly['zone_code']);
    }

    public function test_unknown_zone_disabled_method_and_conflicting_rules(): void
    {
        ShippingZone::query()->create([
            'code' => 'dhaka-only',
            'name' => 'Dhaka',
            'match_type' => 'division',
            'match_value' => 'Dhaka',
            'priority' => 100,
            'enabled' => true,
        ]);

        $service = app(ShippingQuoteService::class);
        try {
            $service->quote('standard', ['division' => 'Sylhet']);
            $this->fail('Unknown zone should fail');
        } catch (DomainException $e) {
            $this->assertSame('shipping_zone_unknown', $e->errorCode());
        }

        ShippingMethod::query()->create([
            'code' => 'express',
            'label' => 'Express Delivery',
            'enabled' => false,
            'sort_order' => 2,
        ]);

        ShippingZoneRate::query()->create([
            'shipping_zone_id' => ShippingZone::query()->value('id'),
            'method_code' => 'standard',
            'amount_minor' => 5000,
            'enabled' => true,
        ]);

        try {
            $service->quote('express', ['division' => 'Dhaka']);
            $this->fail('Disabled method should fail');
        } catch (DomainException $e) {
            $this->assertSame('shipping_method_disabled', $e->errorCode());
        }

        $admin = User::factory()->staff(StaffRole::Admin)->create();
        $this->actingAs($admin);
        $this->postJson('/api/v1/staff/shipping/zones', [
            'code' => 'dhaka-dup',
            'name' => 'Dup',
            'match_type' => 'division',
            'match_value' => 'Dhaka',
            'priority' => 1,
            'enabled' => true,
        ])->assertStatus(422)
            ->assertJsonPath('code', 'shipping_zone_conflict');
    }

    public function test_admin_shipping_settings_crud_and_checkout_quote_endpoint(): void
    {
        $admin = User::factory()->staff(StaffRole::Admin)->create();
        $this->actingAs($admin);

        $this->getJson('/api/v1/staff/shipping/settings')
            ->assertOk()
            ->assertJsonPath('data.config_fallback_active', true);

        $zone = $this->postJson('/api/v1/staff/shipping/zones', [
            'code' => 'wildcard-bd',
            'name' => 'Nationwide',
            'match_type' => 'wildcard',
            'match_value' => '*',
            'priority' => 1,
            'enabled' => true,
        ])->assertCreated()
            ->json('data');

        $this->putJson("/api/v1/staff/shipping/zones/{$zone['id']}/rates", [
            'rates' => [
                ['method_code' => 'standard', 'amount_minor' => 4500, 'enabled' => true],
                ['method_code' => 'express', 'amount_minor' => 11000, 'enabled' => false],
            ],
        ])->assertOk();

        $this->putJson('/api/v1/staff/shipping/methods', [
            'code' => 'standard',
            'label' => 'Standard Delivery',
            'enabled' => true,
            'sort_order' => 1,
        ])->assertOk();

        // Public checkout quote — never trusts client fee amounts (none accepted).
        $quoted = $this->postJson('/api/v1/checkout/shipping-quote', [
            'division' => 'Rajshahi',
            'district' => 'Boalia',
        ])->assertOk()
            ->json('data');

        $this->assertCount(1, $quoted);
        $this->assertSame('standard', $quoted[0]['code']);
        $this->assertSame(4500, $quoted[0]['amount_minor']);

        $guest = User::factory()->create();
        $this->actingAs($guest);
        $this->postJson('/api/v1/staff/shipping/zones', [
            'code' => 'hack',
            'name' => 'Hack',
            'match_type' => 'wildcard',
            'match_value' => '*',
            'enabled' => true,
        ])->assertForbidden();
    }

    public function test_client_cannot_override_shipping_fee_on_checkout_start(): void
    {
        ShippingZone::query()->create([
            'code' => 'all',
            'name' => 'All',
            'match_type' => 'wildcard',
            'match_value' => '*',
            'priority' => 1,
            'enabled' => true,
        ]);
        $zoneId = ShippingZone::query()->value('id');
        ShippingZoneRate::query()->create([
            'shipping_zone_id' => $zoneId,
            'method_code' => 'standard',
            'amount_minor' => 3333,
            'enabled' => true,
        ]);

        $quote = app(ShippingQuoteService::class)->quote('standard', [
            'division' => 'Dhaka',
            'district' => 'Mirpur',
        ]);
        $this->assertSame(3333, $quote['amount_minor']);

        // Shipping quote API ignores any client amount fields entirely.
        $this->postJson('/api/v1/checkout/shipping-quote', [
            'division' => 'Dhaka',
            'district' => 'Mirpur',
            'amount_minor' => 1,
            'shipping_amount_minor' => 1,
        ])->assertOk()
            ->assertJsonPath('data.0.amount_minor', 3333);
    }
}
