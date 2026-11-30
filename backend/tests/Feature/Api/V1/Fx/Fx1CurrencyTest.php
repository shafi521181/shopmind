<?php

namespace Tests\Feature\Api\V1\Fx;

use App\Enums\StaffRole;
use App\Models\ExchangeRate;
use App\Models\Order;
use App\Models\User;
use App\Services\Fx\CurrencyConversionService;
use App\Services\Fx\LiveExchangeRateProvider;
use App\Services\Fx\LocalMockExchangeRateProvider;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class Fx1CurrencyTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config([
            'shopmind.fx.enabled' => true,
            'shopmind.fx.settlement_currency' => 'BDT',
            'shopmind.fx.provider' => 'local_mock',
            'shopmind.fx.live_calls_authorized' => false,
            'shopmind.fx.rate_ttl_seconds' => 86_400,
            'shopmind.fx.display_currencies' => ['BDT', 'USD', 'EUR', 'GBP'],
            'shopmind.fx.mock_rates' => [
                'BDT' => '1',
                'USD' => '0.00820000',
                'EUR' => '0.00750000',
                'GBP' => '0.00650000',
            ],
        ]);
        Http::fake();
    }

    public function test_conversion_is_deterministic_and_half_up(): void
    {
        $fx = app(CurrencyConversionService::class);
        $fx->syncFromProvider(app(LocalMockExchangeRateProvider::class));

        // 100.00 BDT (10000 minor) * 0.0082 = 0.82 USD = 82 minor
        $a = $fx->convertMinor(10_000, 'BDT', 'USD');
        $b = $fx->convertMinor(10_000, 'BDT', 'USD');
        $this->assertSame($a, $b);
        $this->assertSame(82, $a['amount_minor']);
        $this->assertSame('USD', $a['currency']);
        $this->assertTrue($a['converted']);
        $this->assertTrue($a['estimated']);

        // 0.5 fractional minor → half-up: 12345 * 0.0082 = 101.229 → 101
        $half = $fx->convertMinor(12_345, 'BDT', 'USD');
        $this->assertSame(101, $half['amount_minor']);
        Http::assertNothingSent();
    }

    public function test_stale_rate_is_not_used_and_non_settlement_source_falls_back(): void
    {
        ExchangeRate::query()->create([
            'base_currency' => 'BDT',
            'quote_currency' => 'USD',
            'rate' => '0.00820000',
            'source' => 'local_mock',
            'effective_at' => now()->subDay(),
            'fetched_at' => now()->subDay(),
            'expires_at' => now()->subMinute(),
            'is_mock' => true,
            'meta' => [],
        ]);

        $fx = app(CurrencyConversionService::class);
        $this->assertNull($fx->resolveRate('BDT', 'USD'));

        // FX-1 only converts from settlement BDT — other sources fall back safely.
        $fallback = $fx->convertMinor(1_000, 'USD', 'BDT');
        $this->assertTrue($fallback['fallback']);
        $this->assertFalse($fallback['converted']);
        $this->assertSame(1_000, $fallback['amount_minor']);
        $this->assertSame('USD', $fallback['currency']);

        $this->expectException(\InvalidArgumentException::class);
        $fx->convertMinor(1000, 'BDT', 'JPY');
    }

    public function test_missing_quote_falls_back_after_catalog_without_http(): void
    {
        $fx = app(CurrencyConversionService::class);
        // No rates seeded — ensureRates loads mock
        $result = $fx->convertMinor(5_000, 'BDT', 'GBP');
        $this->assertTrue($result['converted']);
        $this->assertSame('GBP', $result['currency']);
        // 5000 * 0.0065 = 32.5 → 33 half-up
        $this->assertSame(33, $result['amount_minor']);
        Http::assertNothingSent();
    }

    public function test_public_catalog_and_convert_reject_client_rates(): void
    {
        $this->getJson('/api/v1/fx/currencies')
            ->assertOk()
            ->assertJsonPath('data.settlement_currency', 'BDT')
            ->assertJsonPath('data.display_only', true)
            ->assertJsonPath('data.client_rates_trusted', false)
            ->assertJsonPath('data.accuracy_status', 'UNVERIFIED');

        $this->getJson('/api/v1/fx/convert?amount_minor=10000&to=USD&rate=9.99')
            ->assertStatus(422);

        $this->getJson('/api/v1/fx/convert?amount_minor=10000&to=USD')
            ->assertOk()
            ->assertJsonPath('data.output.amount_minor', 82)
            ->assertJsonPath('data.settlement_currency', 'BDT')
            ->assertJsonPath('data.display_only', true);

        Http::assertNothingSent();
    }

    public function test_staff_fx_settings_authorized_and_hides_secrets(): void
    {
        $customer = User::factory()->create();
        $this->actingAs($customer)
            ->getJson('/api/v1/staff/fx/settings')
            ->assertForbidden();

        $staff = User::factory()->staff(StaffRole::Admin)->create();
        $this->actingAs($staff);
        $payload = $this->getJson('/api/v1/staff/fx/settings')
            ->assertOk()
            ->json('data');

        $this->assertSame('BDT', $payload['settlement_currency']);
        $this->assertTrue($payload['settlement_locked']);
        $this->assertFalse($payload['credentials_exposed']);
        $this->assertArrayNotHasKey('api_key', $payload);
        $this->assertArrayNotHasKey('api_secret', $payload);

        $this->postJson('/api/v1/staff/fx/rates/refresh', [
            'provider' => 'local_mock',
            'api_key' => 'should-fail',
        ])->assertStatus(422);

        $this->postJson('/api/v1/staff/fx/rates/refresh', ['provider' => 'local_mock'])
            ->assertOk()
            ->assertJsonPath('data.payment_currency_unchanged', true);

        Http::assertNothingSent();
    }

    public function test_live_provider_refuses_without_authorization(): void
    {
        $this->expectException(\RuntimeException::class);
        app(LiveExchangeRateProvider::class)->fetchRates('BDT', ['USD']);
    }

    public function test_commerce_invariants_orders_remain_bdt(): void
    {
        $order = Order::factory()->create([
            'currency_code' => 'BDT',
            'total_amount_minor' => 250_000,
            'payment_status' => 'pending',
        ]);

        $fx = app(CurrencyConversionService::class);
        $fx->syncFromProvider(app(LocalMockExchangeRateProvider::class));
        $fx->convertMinor((int) $order->total_amount_minor, 'BDT', 'USD');

        $fresh = $order->fresh();
        $this->assertSame('BDT', $fresh->currency_code);
        $this->assertSame(250_000, (int) $fresh->total_amount_minor);
        $this->assertSame('pending', $fresh->payment_status->value ?? $fresh->payment_status);
        Http::assertNothingSent();
    }

    public function test_currency_fallback_when_unsupported_display_list(): void
    {
        config(['shopmind.fx.display_currencies' => ['USD']]); // missing BDT — service prepends settlement
        $fx = app(CurrencyConversionService::class);
        $this->assertContains('BDT', $fx->displayCurrencies());
        $this->assertTrue($fx->isSupported('BDT'));
    }
}
