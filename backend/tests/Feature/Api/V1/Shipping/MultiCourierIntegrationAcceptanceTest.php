<?php

namespace Tests\Feature\Api\V1\Shipping;

use App\Enums\StaffRole;
use App\Exceptions\DomainException;
use App\Models\InventoryBalance;
use App\Models\Order;
use App\Models\Shipment;
use App\Models\User;
use App\Models\Warehouse;
use App\Services\Shipping\Providers\Pathao\PathaoShippingProvider;
use App\Services\Shipping\Providers\SandboxShippingProvider;
use App\Services\Shipping\Providers\Steadfast\SteadfastShippingProvider;
use App\Services\Shipping\ShippingIntegrationService;
use App\Services\Shipping\ShippingProviderManager;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class MultiCourierIntegrationAcceptanceTest extends TestCase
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
            'shopmind.shipping_providers.pathao.retry_backoff_ms' => [0, 0, 0],
            'shopmind.shipping_providers.steadfast.enabled' => true,
            'shopmind.shipping_providers.steadfast.api_key' => 'sf-key',
            'shopmind.shipping_providers.steadfast.secret_key' => 'sf-secret',
            'shopmind.shipping_providers.steadfast.sandbox' => true,
            'shopmind.shipping_providers.steadfast.base_url' => 'https://portal.packzy.com/api/v1',
            'shopmind.shipping_providers.steadfast.retry_backoff_ms' => [0, 0, 0],
        ]);
    }

    public function test_provider_selection_defaults_to_sandbox_and_validates_live_credentials(): void
    {
        $manager = app(ShippingProviderManager::class);
        $this->assertInstanceOf(SandboxShippingProvider::class, $manager->driver());
        $this->assertInstanceOf(PathaoShippingProvider::class, $manager->driver('pathao'));
        $this->assertInstanceOf(SteadfastShippingProvider::class, $manager->driver('steadfast'));

        config(['shopmind.shipping_providers.pathao.enabled' => false]);
        try {
            $manager->driver('pathao');
            $this->fail('Pathao should reject incomplete config');
        } catch (DomainException $e) {
            $this->assertSame('shipping_provider_unavailable', $e->errorCode());
        }

        config([
            'shopmind.shipping_providers.pathao.enabled' => true,
            'shopmind.shipping_providers.steadfast.api_key' => '',
        ]);
        try {
            $manager->driver('steadfast');
            $this->fail('Steadfast should reject incomplete config');
        } catch (DomainException $e) {
            $this->assertSame('shipping_provider_unavailable', $e->errorCode());
        }
    }

    public function test_sandbox_staff_register_sync_and_guest_track_expose_identifiers(): void
    {
        $admin = User::factory()->staff(StaffRole::Manager)->create();
        $order = $this->guestOrder('ORD-SHIP1B-SBX');
        $shipment = $this->packedShipment($order, 'SHP-SHIP1B-SBX');
        $onHandBefore = InventoryBalance::query()->sum('on_hand');

        $this->actingAs($admin);
        $registered = $this->postJson("/api/v1/staff/shipments/{$shipment->id}/register")
            ->assertOk();

        $this->assertTrue($registered->json('data.shipment.is_sandbox'));
        $this->assertNotEmpty($registered->json('data.shipment.tracking_number'));
        $this->assertNotEmpty($registered->json('data.shipment.provider_shipment_id'));
        $this->assertStringContainsString('sandbox', (string) $registered->json('data.shipment.tracking_url'));
        $this->assertStringContainsString('Sandbox', (string) $registered->json('data.warning'));

        $synced = $this->postJson("/api/v1/staff/shipments/{$shipment->id}/sync-tracking")
            ->assertOk();
        $this->assertTrue($synced->json('data.tracking_is_fictional'));
        $events = collect($synced->json('data.shipment.tracking_events'))->pluck('description')->implode(' ');
        $this->assertStringContainsString('FICTIONAL', $events);

        $this->postJson("/api/v1/staff/shipments/{$shipment->id}/register")
            ->assertStatus(422)
            ->assertJsonPath('code', 'duplicate_courier_booking');

        $tracked = $this->postJson('/api/v1/orders/track', [
            'order_number' => $order->order_number,
            'phone' => '01700000999',
        ])->assertOk();

        $this->assertSame($registered->json('data.shipment.tracking_number'), $tracked->json('data.shipments.0.tracking_number'));
        $this->assertNotEmpty($tracked->json('data.shipments.0.tracking_url'));
        $this->assertNotEmpty($tracked->json('data.shipments.0.events'));

        $this->assertSame($onHandBefore, (int) InventoryBalance::query()->sum('on_hand'));
    }

    public function test_pathao_register_and_sync_through_integration_service(): void
    {
        Http::fake([
            'courier-api-sandbox.pathao.com/aladdin/api/v1/issue-token' => Http::response([
                'access_token' => 'tok',
                'expires_in' => 3600,
                'refresh_token' => 'ref',
            ], 200),
            'courier-api-sandbox.pathao.com/aladdin/api/v1/orders' => Http::response([
                'data' => [
                    'consignment_id' => 'PTH-9001',
                    'merchant_order_id' => 'ORD-SHIP1B-PTH',
                    'order_status' => 'Pending',
                ],
            ], 200),
            'courier-api-sandbox.pathao.com/aladdin/api/v1/orders/PTH-9001/info' => Http::response([
                'data' => [
                    'consignment_id' => 'PTH-9001',
                    'order_status' => 'In Transit',
                    'order_status_slug' => 'In Transit',
                    'updated_at' => '2026-11-22T12:00:00+06:00',
                ],
            ], 200),
        ]);

        $order = $this->guestOrder('ORD-SHIP1B-PTH');
        $shipment = $this->packedShipment($order, 'SHP-SHIP1B-PTH');
        $service = app(ShippingIntegrationService::class);

        $registered = $service->registerWithProvider($shipment, 'pathao');
        $this->assertSame('pathao', $registered->shipping_provider);
        $this->assertSame('PTH-9001', $registered->provider_shipment_id);
        $this->assertSame('PTH-9001', $registered->tracking_number);
        $this->assertNull($registered->tracking_url);
        $this->assertTrue($registered->is_sandbox);

        $synced = $service->syncTracking($registered->fresh());
        $this->assertTrue($synced->trackingEvents->contains(fn ($e) => $e->status_code === 'in_transit'));
        // Pathao sandbox credentials still set isSandbox(); sync meta mirrors that flag.
        $this->assertTrue((bool) ($synced->provider_meta['tracking_is_fictional'] ?? false));
        $this->assertTrue(
            $synced->trackingEvents->contains(fn ($e) => str_contains((string) $e->description, 'Pathao:') && ! str_contains((string) $e->description, 'FICTIONAL'))
        );

        try {
            $service->registerWithProvider($synced->fresh(), 'pathao');
            $this->fail('Duplicate Pathao registration should fail');
        } catch (DomainException $e) {
            $this->assertSame('duplicate_courier_booking', $e->errorCode());
        }
    }

    public function test_steadfast_register_sync_preserves_tracking_link_and_handles_failures(): void
    {
        Http::fake([
            'portal.packzy.com/api/v1/create_order' => Http::sequence()
                ->push([
                    'status' => 200,
                    'message' => 'Consignment has been created successfully.',
                    'consignment' => [
                        'consignment_id' => 555001,
                        'invoice' => 'ORD-SHIP1B-SF',
                        'tracking_code' => 'SFTRACK01',
                        'tracking_link' => 'https://steadfast.example/t/SFTRACK01',
                        'status' => 'in_review',
                        'cod_amount' => 0,
                    ],
                ], 200)
                ->push(['message' => 'broken'], 200),
            'portal.packzy.com/api/v1/status_by_cid/555001' => Http::sequence()
                ->push(['status' => 200, 'delivery_status' => 'delivered'], 200)
                ->push(['message' => 'Unauthorized'], 401),
        ]);

        $order = $this->guestOrder('ORD-SHIP1B-SF');
        $shipment = $this->packedShipment($order, 'SHP-SHIP1B-SF');
        $service = app(ShippingIntegrationService::class);

        $registered = $service->registerWithProvider($shipment, 'steadfast');
        $this->assertSame('steadfast', $registered->shipping_provider);
        $this->assertSame('555001', $registered->provider_shipment_id);
        $this->assertSame('SFTRACK01', $registered->tracking_number);
        $this->assertSame('https://steadfast.example/t/SFTRACK01', $registered->tracking_url);

        $synced = $service->syncTracking($registered->fresh());
        $this->assertTrue($synced->trackingEvents->contains(fn ($e) => $e->status_code === 'delivered'));

        $badOrder = $this->guestOrder('ORD-SHIP1B-SF-BAD');
        $badShipment = $this->packedShipment($badOrder, 'SHP-SHIP1B-SF-BAD');
        try {
            $service->registerWithProvider($badShipment, 'steadfast');
            $this->fail('Malformed Steadfast create should fail');
        } catch (DomainException $e) {
            $this->assertSame('steadfast_order_malformed', $e->errorCode());
        }

        try {
            $service->syncTracking($registered->fresh());
            $this->fail('Auth failure should surface');
        } catch (DomainException $e) {
            $this->assertSame('steadfast_auth_failed', $e->errorCode());
        }
    }

    public function test_pathao_token_retry_after_unauthorized_then_succeeds(): void
    {
        Http::fake([
            'courier-api-sandbox.pathao.com/aladdin/api/v1/issue-token' => Http::response([
                'access_token' => 'tok-new',
                'expires_in' => 3600,
                'refresh_token' => 'ref',
            ], 200),
            'courier-api-sandbox.pathao.com/aladdin/api/v1/orders/PTH-RETRY/info' => Http::sequence()
                ->push(['message' => 'Unauthenticated'], 401)
                ->push([
                    'data' => [
                        'consignment_id' => 'PTH-RETRY',
                        'order_status' => 'Delivered',
                        'order_status_slug' => 'Delivered',
                        'updated_at' => now()->toIso8601String(),
                    ],
                ], 200),
        ]);

        // Seed an expired/stale token so the first authorized request fails then retries.
        Cache::put(
            'shopmind.pathao.access_token.'.md5('https://courier-api-sandbox.pathao.com|cid'),
            'tok-stale',
            3600
        );

        $order = $this->guestOrder('ORD-SHIP1B-RETRY');
        $shipment = $this->packedShipment($order, 'SHP-SHIP1B-RETRY');
        $shipment->forceFill([
            'shipping_provider' => 'pathao',
            'provider_shipment_id' => 'PTH-RETRY',
            'tracking_number' => 'PTH-RETRY',
            'is_sandbox' => true,
        ])->save();

        $events = app(PathaoShippingProvider::class)->fetchTracking($shipment->fresh());
        $this->assertSame('delivered', $events[0]['status_code']);
    }

    public function test_staff_register_can_select_steadfast_provider_explicitly(): void
    {
        Http::fake([
            'portal.packzy.com/api/v1/create_order' => Http::response([
                'status' => 200,
                'consignment' => [
                    'consignment_id' => 777,
                    'invoice' => 'ORD-SHIP1B-API',
                    'tracking_code' => 'API777',
                    'status' => 'pending',
                ],
            ], 200),
        ]);

        $admin = User::factory()->staff(StaffRole::Manager)->create();
        $order = $this->guestOrder('ORD-SHIP1B-API');
        $shipment = $this->packedShipment($order, 'SHP-SHIP1B-API');

        $this->actingAs($admin);
        $this->postJson("/api/v1/staff/shipments/{$shipment->id}/register", [
            'provider' => 'steadfast',
        ])->assertOk()
            ->assertJsonPath('data.shipment.shipping_provider', 'steadfast')
            ->assertJsonPath('data.shipment.tracking_number', 'API777');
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
                'name' => 'Ship1B Guest',
                'phone' => '01700000999',
                'line1' => '12 Acceptance Road Banani',
                'district' => 'Dhaka',
                'division' => 'Dhaka',
            ],
        ]);
    }

    private function packedShipment(Order $order, string $number): Shipment
    {
        return Shipment::query()->create([
            'shipment_number' => $number,
            'order_id' => $order->id,
            'warehouse_id' => $order->warehouse_id,
            'status' => 'packed',
            'packed_at' => now(),
            'is_sandbox' => false,
        ]);
    }
}
