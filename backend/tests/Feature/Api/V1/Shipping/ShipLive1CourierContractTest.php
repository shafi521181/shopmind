<?php

namespace Tests\Feature\Api\V1\Shipping;

use App\Enums\StaffRole;
use App\Exceptions\DomainException;
use App\Models\Order;
use App\Models\Shipment;
use App\Models\TrackingEvent;
use App\Models\User;
use App\Services\Shipping\CourierProviderReadinessService;
use App\Services\Shipping\Providers\Pathao\PathaoShippingProvider;
use App\Services\Shipping\Providers\Steadfast\SteadfastShippingProvider;
use App\Services\Shipping\ShippingIntegrationService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

/**
 * SHIP-LIVE-1 — mocked Pathao/Steadfast contracts.
 * No real courier HTTP; LIVE_VERIFIED remains false.
 */
class ShipLive1CourierContractTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Cache::flush();
        config([
            'shopmind.shipping_providers.default' => 'sandbox',
            'shopmind.shipping_providers.live_calls_authorized' => false,
            'shopmind.shipping_providers.pathao.live_calls_authorized' => true,
            'shopmind.shipping_providers.steadfast.live_calls_authorized' => true,
            'shopmind.shipping_providers.pathao.enabled' => true,
            'shopmind.shipping_providers.pathao.client_id' => 'cid',
            'shopmind.shipping_providers.pathao.client_secret' => 'csecret-pathao',
            'shopmind.shipping_providers.pathao.username' => 'merchant@example.com',
            'shopmind.shipping_providers.pathao.password' => 'pathao-password-secret',
            'shopmind.shipping_providers.pathao.sandbox' => true,
            'shopmind.shipping_providers.pathao.store_id' => 99,
            'shopmind.shipping_providers.pathao.default_city_id' => 1,
            'shopmind.shipping_providers.pathao.default_zone_id' => 2,
            'shopmind.shipping_providers.pathao.sender_name' => 'ShopMind Warehouse',
            'shopmind.shipping_providers.pathao.sender_phone' => '01700000099',
            'shopmind.shipping_providers.pathao.sandbox_base_url' => 'https://courier-api-sandbox.pathao.com',
            'shopmind.shipping_providers.pathao.webhook_secret' => 'pathao-webhook-secret',
            'shopmind.shipping_providers.pathao.max_attempts' => 3,
            'shopmind.shipping_providers.pathao.retry_backoff_ms' => [0, 0, 0],
            'shopmind.shipping_providers.steadfast.enabled' => true,
            'shopmind.shipping_providers.steadfast.api_key' => 'sf-key-secret',
            'shopmind.shipping_providers.steadfast.secret_key' => 'sf-secret-key',
            'shopmind.shipping_providers.steadfast.sandbox' => true,
            'shopmind.shipping_providers.steadfast.base_url' => 'https://portal.packzy.com/api/v1',
            'shopmind.shipping_providers.steadfast.webhook_token' => 'steadfast-webhook-token',
            'shopmind.shipping_providers.steadfast.max_attempts' => 3,
            'shopmind.shipping_providers.steadfast.retry_backoff_ms' => [0, 0, 0],
        ]);
    }

    public function test_readiness_states_never_claim_live_verified_or_leak_secrets(): void
    {
        $admin = User::factory()->staff(StaffRole::Admin)->create();
        $this->actingAs($admin);

        $data = $this->getJson('/api/v1/staff/shipping/readiness')
            ->assertOk()
            ->json('data');

        $this->assertFalse($data['live_verified_claim']);
        $encoded = json_encode($data);
        $this->assertStringNotContainsString('csecret-pathao', $encoded);
        $this->assertStringNotContainsString('pathao-password-secret', $encoded);
        $this->assertStringNotContainsString('sf-key-secret', $encoded);
        $this->assertStringNotContainsString('sf-secret-key', $encoded);
        $this->assertStringNotContainsString('pathao-webhook-secret', $encoded);
        $this->assertStringNotContainsString('steadfast-webhook-token', $encoded);

        $pathao = collect($data['providers'])->firstWhere('code', 'pathao');
        $this->assertSame(CourierProviderReadinessService::STATE_AUTHORIZED, $pathao['readiness']);
        $this->assertFalse($pathao['live_verified']);

        $steadfast = collect($data['providers'])->firstWhere('code', 'steadfast');
        $this->assertSame(CourierProviderReadinessService::STATE_AUTHORIZED, $steadfast['readiness']);
        $this->assertFalse($steadfast['live_verified']);

        $sandbox = collect($data['providers'])->firstWhere('code', 'sandbox');
        $this->assertSame(CourierProviderReadinessService::STATE_MOCKED, $sandbox['readiness']);
    }

    public function test_unauthorized_http_is_blocked_even_when_credentials_exist(): void
    {
        config([
            'shopmind.shipping_providers.pathao.live_calls_authorized' => false,
            'shopmind.shipping_providers.steadfast.live_calls_authorized' => false,
            'shopmind.shipping_providers.live_calls_authorized' => false,
        ]);
        Http::fake();

        $order = Order::factory()->create([
            'order_number' => 'ORD-BLOCK',
            'payment_method_code' => 'cod',
            'total_amount_minor' => 10000,
            'shipping_address_snapshot' => [
                'name' => 'Test Buyer',
                'phone' => '01712345678',
                'line1' => 'House 12 Road 4 Banani',
                'district' => 'Dhaka',
                'division' => 'Dhaka',
            ],
        ]);
        $shipment = Shipment::query()->create([
            'shipment_number' => 'SHP-BLOCK',
            'order_id' => $order->id,
            'warehouse_id' => $order->warehouse_id,
            'status' => 'packed',
            'packed_at' => now(),
        ]);

        try {
            app(PathaoShippingProvider::class)->createShipment($order, $shipment);
            $this->fail('Expected Pathao gate');
        } catch (DomainException $e) {
            $this->assertSame('shipping_live_calls_not_authorized', $e->errorCode());
        }

        try {
            app(SteadfastShippingProvider::class)->createShipment($order, $shipment);
            $this->fail('Expected Steadfast gate');
        } catch (DomainException $e) {
            $this->assertSame('shipping_live_calls_not_authorized', $e->errorCode());
        }

        Http::assertNothingSent();
    }

    public function test_pathao_mocked_create_cod_and_timeout_classification(): void
    {
        Http::fake([
            'courier-api-sandbox.pathao.com/aladdin/api/v1/issue-token' => Http::response([
                'access_token' => 'tok_live1',
                'expires_in' => 3600,
                'refresh_token' => 'ref_live1',
            ], 200),
            'courier-api-sandbox.pathao.com/aladdin/api/v1/orders' => Http::response([
                'data' => [
                    'consignment_id' => 'CONS-LIVE1',
                    'merchant_order_id' => 'ORD-LIVE1-P',
                    'order_status' => 'Pending',
                    'delivery_fee' => 60,
                ],
            ], 200),
            'courier-api-sandbox.pathao.com/aladdin/api/v1/orders/CONS-TO/info' => function () {
                throw new ConnectionException('Connection timed out');
            },
        ]);

        $order = Order::factory()->create([
            'order_number' => 'ORD-LIVE1-P',
            'payment_method_code' => 'cod',
            'total_amount_minor' => 250000,
            'shipping_address_snapshot' => [
                'name' => 'Test Buyer',
                'phone' => '01712345678',
                'line1' => 'House 12 Road 4 Banani',
                'district' => 'Dhaka',
                'division' => 'Dhaka',
            ],
        ]);
        $shipment = Shipment::query()->create([
            'shipment_number' => 'SHP-LIVE1-P',
            'order_id' => $order->id,
            'warehouse_id' => $order->warehouse_id,
            'status' => 'packed',
            'packed_at' => now(),
        ]);

        $result = app(PathaoShippingProvider::class)->createShipment($order, $shipment);
        $this->assertSame('CONS-LIVE1', $result['provider_shipment_id']);

        Http::assertSent(function ($request) {
            return str_contains($request->url(), '/aladdin/api/v1/orders')
                && ! str_contains($request->url(), 'issue-token')
                && $request['amount_to_collect'] === 2500
                && $request['item_weight'] >= 0.5
                && $request['merchant_order_id'] === 'ORD-LIVE1-P';
        });

        $timeoutShipment = Shipment::query()->create([
            'shipment_number' => 'SHP-LIVE1-TO',
            'order_id' => $order->id,
            'warehouse_id' => $order->warehouse_id,
            'status' => 'shipped',
            'provider_shipment_id' => 'CONS-TO',
            'shipping_provider' => 'pathao',
        ]);

        try {
            app(PathaoShippingProvider::class)->fetchTracking($timeoutShipment);
            $this->fail('Expected timeout');
        } catch (DomainException $e) {
            $this->assertSame('pathao_timeout', $e->errorCode());
            $this->assertSame(504, $e->status());
            $errors = json_encode($e->errors());
            $this->assertStringNotContainsString('tok_live1', $errors);
            $this->assertStringNotContainsString('01712345678', $errors);
        }
    }

    public function test_steadfast_mocked_rejection_and_replay_protection(): void
    {
        Http::fake([
            'portal.packzy.com/api/v1/create_order' => Http::response([
                'status' => 422,
                'message' => 'The invoice has already exist.',
            ], 200),
            'portal.packzy.com/api/v1/status_by_cid/SF-LIVE1' => Http::response([
                'status' => 200,
                'delivery_status' => 'delivered',
            ], 200),
        ]);

        $order = Order::factory()->create([
            'order_number' => 'ORD-LIVE1-SF',
            'payment_method_code' => 'cod',
            'total_amount_minor' => 9900,
            'shipping_address_snapshot' => [
                'name' => 'Buyer Name',
                'phone' => '01712345678',
                'line1' => 'House 12 Road 4 Banani',
                'district' => 'Dhaka',
                'division' => 'Dhaka',
            ],
        ]);
        $shipment = Shipment::query()->create([
            'shipment_number' => 'SHP-LIVE1-SF',
            'order_id' => $order->id,
            'warehouse_id' => $order->warehouse_id,
            'status' => 'packed',
            'packed_at' => now(),
        ]);

        try {
            app(SteadfastShippingProvider::class)->createShipment($order, $shipment);
            $this->fail('Expected duplicate rejection');
        } catch (DomainException $e) {
            $this->assertSame('duplicate_courier_booking', $e->errorCode());
        }

        $tracked = Shipment::query()->create([
            'shipment_number' => 'SHP-LIVE1-SF-T',
            'order_id' => $order->id,
            'warehouse_id' => $order->warehouse_id,
            'status' => 'shipped',
            'shipping_provider' => 'steadfast',
            'provider_shipment_id' => 'SF-LIVE1',
            'tracking_number' => 'TRK-LIVE1',
        ]);

        $this->postJson('/api/v1/webhooks/shipping/steadfast', [
            'consignment_id' => 'SF-LIVE1',
        ], [
            'Authorization' => 'Bearer steadfast-webhook-token',
            'Idempotency-Key' => 'sf-live1-replay',
        ])->assertOk();

        $this->postJson('/api/v1/webhooks/shipping/steadfast', [
            'consignment_id' => 'SF-LIVE1',
        ], [
            'Authorization' => 'Bearer steadfast-webhook-token',
            'Idempotency-Key' => 'sf-live1-replay',
        ])->assertOk()
            ->assertJsonPath('message', 'Duplicate webhook ignored');

        $tracked->refresh();
        $this->assertSame(1, TrackingEvent::query()->where('shipment_id', $tracked->id)->count());
        $this->assertSame('delivered', TrackingEvent::query()->where('shipment_id', $tracked->id)->value('status_code'));
        $this->assertSame(9900, (int) $order->fresh()->total_amount_minor);
    }

    public function test_pathao_webhook_replay_and_invalid_signature(): void
    {
        Http::fake([
            'courier-api-sandbox.pathao.com/aladdin/api/v1/issue-token' => Http::response([
                'access_token' => 'tok',
                'expires_in' => 3600,
            ], 200),
            'courier-api-sandbox.pathao.com/aladdin/api/v1/orders/PTH-LIVE1/info' => Http::response([
                'data' => [
                    'consignment_id' => 'PTH-LIVE1',
                    'order_status' => 'Returned',
                    'order_status_slug' => 'Returned',
                    'updated_at' => '2026-11-23T12:00:00+06:00',
                ],
            ], 200),
        ]);

        $order = Order::factory()->create(['order_number' => 'ORD-PTH-LIVE1']);
        $shipment = Shipment::query()->create([
            'shipment_number' => 'SHP-PTH-LIVE1',
            'order_id' => $order->id,
            'warehouse_id' => $order->warehouse_id,
            'status' => 'shipped',
            'shipping_provider' => 'pathao',
            'provider_shipment_id' => 'PTH-LIVE1',
        ]);

        $payload = [
            'event' => 'order.updated',
            'consignment_id' => 'PTH-LIVE1',
            'updated_at' => '2026-11-23T12:00:00+06:00',
        ];

        $this->postJson('/api/v1/webhooks/shipping/pathao', $payload, [
            'X-PATHAO-Signature' => 'wrong',
        ])->assertStatus(401);

        $this->postJson('/api/v1/webhooks/shipping/pathao', $payload, [
            'X-PATHAO-Signature' => 'pathao-webhook-secret',
            'Idempotency-Key' => 'pth-live1-replay',
        ])->assertStatus(202);

        $this->postJson('/api/v1/webhooks/shipping/pathao', $payload, [
            'X-PATHAO-Signature' => 'pathao-webhook-secret',
            'Idempotency-Key' => 'pth-live1-replay',
        ])->assertStatus(202)
            ->assertJsonPath('message', 'Duplicate webhook ignored');

        $shipment->refresh();
        $this->assertSame(1, $shipment->trackingEvents()->count());
        $this->assertSame('returned', $shipment->trackingEvents()->value('status_code'));

        // Reconciliation field present; financial totals untouched.
        app(ShippingIntegrationService::class)->syncTracking($shipment->fresh());
        $this->assertSame(0, (int) ($shipment->fresh()->provider_meta['last_sync_events_added'] ?? -1));
        $this->assertSame((int) $order->total_amount_minor, (int) $order->fresh()->total_amount_minor);
    }

    public function test_configured_without_authorize_is_not_authorized_state(): void
    {
        config([
            'shopmind.shipping_providers.pathao.live_calls_authorized' => false,
            'shopmind.shipping_providers.steadfast.live_calls_authorized' => false,
        ]);

        $report = app(CourierProviderReadinessService::class)->report();
        $pathao = collect($report['providers'])->firstWhere('code', 'pathao');
        $this->assertSame(CourierProviderReadinessService::STATE_CONFIGURED, $pathao['readiness']);
        $this->assertContains(
            'Credentials present but PATHAO_LIVE_CALLS_AUTHORIZED (or SHIPPING_LIVE_CALLS_AUTHORIZED) is false.',
            $pathao['blockers'],
        );
    }
}
