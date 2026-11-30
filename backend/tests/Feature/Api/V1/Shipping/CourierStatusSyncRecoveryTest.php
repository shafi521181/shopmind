<?php

namespace Tests\Feature\Api\V1\Shipping;

use App\Models\InventoryBalance;
use App\Models\Order;
use App\Models\Shipment;
use App\Models\TrackingEvent;
use App\Models\Warehouse;
use App\Services\Shipping\CourierTrackingSyncService;
use App\Services\Shipping\ShippingIntegrationService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class CourierStatusSyncRecoveryTest extends TestCase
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
            'shopmind.shipping_providers.pathao.client_secret' => 'csecret',
            'shopmind.shipping_providers.pathao.username' => 'merchant@example.com',
            'shopmind.shipping_providers.pathao.password' => 'secret',
            'shopmind.shipping_providers.pathao.sandbox' => true,
            'shopmind.shipping_providers.pathao.store_id' => 99,
            'shopmind.shipping_providers.pathao.default_city_id' => 1,
            'shopmind.shipping_providers.pathao.default_zone_id' => 2,
            'shopmind.shipping_providers.pathao.sender_name' => 'ShopMind Warehouse',
            'shopmind.shipping_providers.pathao.sender_phone' => '01700000099',
            'shopmind.shipping_providers.pathao.sandbox_base_url' => 'https://courier-api-sandbox.pathao.com',
            'shopmind.shipping_providers.pathao.webhook_secret' => 'pathao-webhook-secret',
            'shopmind.shipping_providers.pathao.retry_backoff_ms' => [0, 0, 0],
            'shopmind.shipping_providers.steadfast.enabled' => true,
            'shopmind.shipping_providers.steadfast.api_key' => 'sf-key',
            'shopmind.shipping_providers.steadfast.secret_key' => 'sf-secret',
            'shopmind.shipping_providers.steadfast.sandbox' => true,
            'shopmind.shipping_providers.steadfast.base_url' => 'https://portal.packzy.com/api/v1',
            'shopmind.shipping_providers.steadfast.webhook_token' => 'steadfast-webhook-token',
            'shopmind.shipping_providers.steadfast.webhook_require_signature' => false,
            'shopmind.shipping_providers.steadfast.retry_backoff_ms' => [0, 0, 0],
            'shopmind.shipping_sync.batch_limit' => 50,
            'shopmind.shipping_sync.min_interval_minutes' => 10,
            'shopmind.shipping_sync.stale_after_days' => 45,
        ]);
    }

    public function test_pathao_webhook_handshake_and_signal_sync_refetch_status(): void
    {
        Http::fake([
            'courier-api-sandbox.pathao.com/aladdin/api/v1/issue-token' => Http::response([
                'access_token' => 'tok',
                'expires_in' => 3600,
            ], 200),
            'courier-api-sandbox.pathao.com/aladdin/api/v1/orders/PTH-1C-1/info' => Http::response([
                'data' => [
                    'consignment_id' => 'PTH-1C-1',
                    'order_status' => 'In Transit',
                    'order_status_slug' => 'In Transit',
                    'updated_at' => '2026-11-22T12:00:00+06:00',
                ],
            ], 200),
        ]);

        $this->postJson('/api/v1/webhooks/shipping/pathao', ['event' => 'webhook_integration'], [
            'X-PATHAO-Signature' => 'pathao-webhook-secret',
        ])->assertStatus(202)
            ->assertHeader('X-Pathao-Merchant-Webhook-Integration-Secret', 'pathao-webhook-secret');

        $order = $this->guestOrder('ORD-SHIP1C-PTH');
        $shipment = $this->courierShipment($order, 'SHP-SHIP1C-PTH', 'pathao', 'PTH-1C-1');
        $onHandBefore = InventoryBalance::query()->sum('on_hand');
        $totalBefore = (int) $order->total_amount_minor;

        $this->postJson('/api/v1/webhooks/shipping/pathao', [
            'event' => 'order.updated',
            'consignment_id' => 'PTH-1C-1',
            'order_status' => 'Delivered', // payload status must NOT be trusted alone
        ], [
            'X-PATHAO-Signature' => 'pathao-webhook-secret',
        ])->assertStatus(202);

        $shipment->refresh();
        $this->assertSame(1, $shipment->trackingEvents()->count());
        $this->assertSame('in_transit', $shipment->trackingEvents()->value('status_code'));
        $this->assertSame($onHandBefore, (int) InventoryBalance::query()->sum('on_hand'));
        $this->assertSame($totalBefore, (int) $order->fresh()->total_amount_minor);
    }

    public function test_pathao_webhook_rejects_bad_signature_and_disabled_secret(): void
    {
        $this->postJson('/api/v1/webhooks/shipping/pathao', ['event' => 'webhook_integration'], [
            'X-PATHAO-Signature' => 'wrong',
        ])->assertStatus(401)
            ->assertJsonPath('code', 'shipping_webhook_unauthorized');

        config(['shopmind.shipping_providers.pathao.webhook_secret' => '']);
        $this->postJson('/api/v1/webhooks/shipping/pathao', ['event' => 'webhook_integration'], [
            'X-PATHAO-Signature' => 'anything',
        ])->assertStatus(503)
            ->assertJsonPath('code', 'shipping_webhook_not_configured');
    }

    public function test_steadfast_webhook_bearer_auth_and_idempotency_key_dedupe(): void
    {
        Http::fake([
            'portal.packzy.com/api/v1/status_by_cid/SF-1C-1' => Http::response([
                'status' => 200,
                'delivery_status' => 'in_review',
            ], 200),
        ]);

        $order = $this->guestOrder('ORD-SHIP1C-SF');
        $this->courierShipment($order, 'SHP-SHIP1C-SF', 'steadfast', 'SF-1C-1', 'TRK-SF-1');

        $headers = [
            'Authorization' => 'Bearer steadfast-webhook-token',
            'Idempotency-Key' => 'idem-ship1c-1',
        ];

        $this->postJson('/api/v1/webhooks/shipping/steadfast', [
            'consignment_id' => 'SF-1C-1',
            'delivery_status' => 'delivered',
        ], $headers)->assertOk();

        $this->assertSame(1, TrackingEvent::query()->count());

        $this->postJson('/api/v1/webhooks/shipping/steadfast', [
            'consignment_id' => 'SF-1C-1',
            'delivery_status' => 'delivered',
        ], $headers)->assertOk()
            ->assertJsonPath('message', 'Duplicate webhook ignored');

        $this->assertSame(1, TrackingEvent::query()->count());
    }

    public function test_duplicate_status_sync_does_not_repeat_tracking_events(): void
    {
        Http::fake([
            'courier-api-sandbox.pathao.com/aladdin/api/v1/issue-token' => Http::response([
                'access_token' => 'tok',
                'expires_in' => 3600,
            ], 200),
            'courier-api-sandbox.pathao.com/aladdin/api/v1/orders/PTH-DUP/info' => Http::response([
                'data' => [
                    'consignment_id' => 'PTH-DUP',
                    'order_status' => 'In Transit',
                    'order_status_slug' => 'In Transit',
                    'updated_at' => '2026-11-22T12:00:00+06:00',
                ],
            ], 200),
        ]);

        $order = $this->guestOrder('ORD-SHIP1C-DUP');
        $shipment = $this->courierShipment($order, 'SHP-SHIP1C-DUP', 'pathao', 'PTH-DUP');
        $service = app(ShippingIntegrationService::class);

        $service->syncTracking($shipment);
        $service->syncTracking($shipment->fresh());

        $this->assertSame(1, TrackingEvent::query()->where('shipment_id', $shipment->id)->count());
        $this->assertSame(0, (int) ($shipment->fresh()->provider_meta['last_sync_events_added'] ?? -1));
    }

    public function test_polling_sync_records_provider_errors_and_skips_recent_or_stale(): void
    {
        Http::fake([
            'courier-api-sandbox.pathao.com/aladdin/api/v1/issue-token' => Http::response([
                'access_token' => 'tok',
                'expires_in' => 3600,
            ], 200),
            'courier-api-sandbox.pathao.com/aladdin/api/v1/orders/PTH-OK/info' => Http::response([
                'data' => [
                    'consignment_id' => 'PTH-OK',
                    'order_status' => 'Picked',
                    'order_status_slug' => 'Picked',
                    'updated_at' => '2026-11-22T10:00:00+06:00',
                ],
            ], 200),
            'courier-api-sandbox.pathao.com/aladdin/api/v1/orders/PTH-FAIL/info' => Http::response([
                'message' => 'upstream timeout',
            ], 504),
        ]);

        $orderOk = $this->guestOrder('ORD-SHIP1C-OK');
        $ok = $this->courierShipment($orderOk, 'SHP-SHIP1C-OK', 'pathao', 'PTH-OK');

        $orderFail = $this->guestOrder('ORD-SHIP1C-FAIL');
        $fail = $this->courierShipment($orderFail, 'SHP-SHIP1C-FAIL', 'pathao', 'PTH-FAIL');

        $orderRecent = $this->guestOrder('ORD-SHIP1C-RECENT');
        $recent = $this->courierShipment($orderRecent, 'SHP-SHIP1C-RECENT', 'pathao', 'PTH-RECENT');
        $recent->forceFill([
            'provider_meta' => ['last_tracking_sync_at' => now()->toIso8601String()],
        ])->save();

        $orderStale = $this->guestOrder('ORD-SHIP1C-STALE');
        $stale = $this->courierShipment($orderStale, 'SHP-SHIP1C-STALE', 'pathao', 'PTH-STALE');
        $stale->forceFill(['updated_at' => now()->subDays(60)])->save();

        $orderTerminal = $this->guestOrder('ORD-SHIP1C-TERM');
        $terminal = $this->courierShipment($orderTerminal, 'SHP-SHIP1C-TERM', 'pathao', 'PTH-TERM');
        $terminal->forceFill(['status' => 'delivered'])->save();

        $result = app(CourierTrackingSyncService::class)->syncDue(50, 10);

        $this->assertSame(1, $result['synced']);
        $this->assertGreaterThanOrEqual(1, $result['failed']);
        $this->assertGreaterThanOrEqual(1, $result['skipped']); // recently synced interval guard

        $fail->refresh();
        $this->assertNotEmpty($fail->provider_meta['last_sync_error'] ?? null);
        $this->assertSame(1, (int) ($fail->provider_meta['sync_failure_count'] ?? 0));
        $this->assertSame(0, TrackingEvent::query()->where('shipment_id', $stale->id)->count());
        $this->assertSame(0, TrackingEvent::query()->where('shipment_id', $terminal->id)->count());

        $this->artisan('shipping:sync-tracking', ['--min-interval' => 10])
            ->assertFailed();
    }

    public function test_webhook_unknown_consignment_is_acknowledged_without_creating_events(): void
    {
        $this->postJson('/api/v1/webhooks/shipping/pathao', [
            'event' => 'order.updated',
            'consignment_id' => 'UNKNOWN-PTH',
        ], [
            'X-PATHAO-Signature' => 'pathao-webhook-secret',
        ])->assertStatus(202);

        $this->postJson('/api/v1/webhooks/shipping/steadfast', [
            'consignment_id' => 'UNKNOWN-SF',
        ], [
            'Authorization' => 'Bearer steadfast-webhook-token',
        ])->assertOk();

        $this->assertSame(0, TrackingEvent::query()->count());
    }

    private function guestOrder(string $orderNumber): Order
    {
        $warehouse = Warehouse::factory()->create(['is_default' => true, 'status' => 'active']);

        return Order::factory()->create([
            'order_number' => $orderNumber,
            'user_id' => null,
            'warehouse_id' => $warehouse->id,
            'payment_method_code' => 'cod',
            'total_amount_minor' => 150000,
            'shipping_address_snapshot' => [
                'name' => 'Ship1C Guest',
                'phone' => '01700000999',
                'line1' => '12 Sync Road Banani',
                'district' => 'Dhaka',
                'division' => 'Dhaka',
            ],
        ]);
    }

    private function courierShipment(
        Order $order,
        string $number,
        string $provider,
        string $providerShipmentId,
        ?string $trackingNumber = null,
    ): Shipment {
        return Shipment::query()->create([
            'shipment_number' => $number,
            'order_id' => $order->id,
            'warehouse_id' => $order->warehouse_id,
            'status' => 'packed',
            'packed_at' => now(),
            'shipping_provider' => $provider,
            'provider_shipment_id' => $providerShipmentId,
            'tracking_number' => $trackingNumber ?? $providerShipmentId,
            'is_sandbox' => true,
            'provider_meta' => [],
        ]);
    }
}
