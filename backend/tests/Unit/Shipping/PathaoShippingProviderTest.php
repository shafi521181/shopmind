<?php

namespace Tests\Unit\Shipping;

use App\Exceptions\DomainException;
use App\Models\Order;
use App\Models\Shipment;
use App\Services\Shipping\Providers\Pathao\PathaoShippingProvider;
use App\Services\Shipping\ShippingProviderManager;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class PathaoShippingProviderTest extends TestCase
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
        ]);
    }

    public function test_manager_selects_pathao_when_credentials_ready(): void
    {
        $driver = app(ShippingProviderManager::class)->driver('pathao');
        $this->assertInstanceOf(PathaoShippingProvider::class, $driver);
        $this->assertSame('pathao', $driver->code());
        $this->assertTrue($driver->isSandbox());
    }

    public function test_manager_keeps_sandbox_default_and_steadfast_unavailable(): void
    {
        $this->assertSame('sandbox', app(ShippingProviderManager::class)->driver()->code());

        try {
            app(ShippingProviderManager::class)->driver('steadfast');
            $this->fail('Steadfast should remain unavailable');
        } catch (DomainException $e) {
            $this->assertSame('shipping_provider_unavailable', $e->errorCode());
            $this->assertSame(503, $e->status());
        }
    }

    public function test_manager_rejects_pathao_without_credentials(): void
    {
        config(['shopmind.shipping_providers.pathao.enabled' => false]);

        try {
            app(ShippingProviderManager::class)->driver('pathao');
            $this->fail('Pathao should be unavailable without credentials');
        } catch (DomainException $e) {
            $this->assertSame('shipping_provider_unavailable', $e->errorCode());
        }
    }

    public function test_create_shipment_uses_documented_order_endpoint_and_maps_consignment(): void
    {
        Http::fake([
            'courier-api-sandbox.pathao.com/aladdin/api/v1/issue-token' => Http::response([
                'token_type' => 'Bearer',
                'expires_in' => 3600,
                'access_token' => 'tok_test',
                'refresh_token' => 'ref_test',
            ], 200),
            'courier-api-sandbox.pathao.com/aladdin/api/v1/orders' => Http::response([
                'message' => 'Order Created Successfully',
                'type' => 'success',
                'code' => 200,
                'data' => [
                    'consignment_id' => 'CONS-1001',
                    'merchant_order_id' => 'ORD-PATHAO-1',
                    'order_status' => 'Pending',
                    'delivery_fee' => 60,
                ],
            ], 200),
        ]);

        $order = Order::factory()->create([
            'order_number' => 'ORD-PATHAO-1',
            'payment_method_code' => 'cod',
            'total_amount_minor' => 150000,
            'shipping_address_snapshot' => [
                'name' => 'Test Buyer',
                'phone' => '01712345678',
                'line1' => 'House 12 Road 4 Banani',
                'district' => 'Dhaka',
                'division' => 'Dhaka',
            ],
        ]);
        $shipment = Shipment::query()->create([
            'shipment_number' => 'SHP-P1',
            'order_id' => $order->id,
            'warehouse_id' => $order->warehouse_id,
            'status' => 'packed',
            'packed_at' => now(),
        ]);

        $result = app(PathaoShippingProvider::class)->createShipment($order, $shipment);

        $this->assertSame('CONS-1001', $result['provider_shipment_id']);
        $this->assertSame('CONS-1001', $result['tracking_number']);
        $this->assertTrue($result['meta']['sandbox']);

        Http::assertSent(function ($request) {
            return $request->url() === 'https://courier-api-sandbox.pathao.com/aladdin/api/v1/orders'
                && $request['store_id'] === 99
                && $request['merchant_order_id'] === 'ORD-PATHAO-1'
                && $request['recipient_city'] === 1
                && $request['recipient_zone'] === 2
                && $request['amount_to_collect'] === 1500
                && $request->hasHeader('Authorization', 'Bearer tok_test');
        });
    }

    public function test_fetch_tracking_maps_pathao_status(): void
    {
        Http::fake([
            'courier-api-sandbox.pathao.com/aladdin/api/v1/issue-token' => Http::response([
                'access_token' => 'tok_test',
                'expires_in' => 3600,
                'refresh_token' => 'ref',
            ], 200),
            'courier-api-sandbox.pathao.com/aladdin/api/v1/orders/CONS-9/info' => Http::response([
                'data' => [
                    'consignment_id' => 'CONS-9',
                    'merchant_order_id' => 'ORD-9',
                    'order_status' => 'In Transit',
                    'order_status_slug' => 'In Transit',
                    'updated_at' => '2026-11-22T10:00:00+06:00',
                ],
            ], 200),
        ]);

        $order = Order::factory()->create();
        $shipment = Shipment::query()->create([
            'shipment_number' => 'SHP-P2',
            'order_id' => $order->id,
            'warehouse_id' => $order->warehouse_id,
            'status' => 'shipped',
            'provider_shipment_id' => 'CONS-9',
            'shipping_provider' => 'pathao',
        ]);

        $events = app(PathaoShippingProvider::class)->fetchTracking($shipment);
        $this->assertSame('in_transit', $events[0]['status_code']);
        $this->assertStringContainsString('Pathao:', $events[0]['description']);
        $this->assertFalse($events[0]['is_fictional']);
    }

    public function test_duplicate_local_booking_is_rejected(): void
    {
        $order = Order::factory()->create([
            'shipping_address_snapshot' => [
                'name' => 'Test Buyer',
                'phone' => '01712345678',
                'line1' => 'House 12 Road 4 Banani',
                'district' => 'Dhaka',
                'division' => 'Dhaka',
            ],
        ]);
        $shipment = Shipment::query()->create([
            'shipment_number' => 'SHP-P3',
            'order_id' => $order->id,
            'warehouse_id' => $order->warehouse_id,
            'status' => 'packed',
            'provider_shipment_id' => 'EXISTING',
            'shipping_provider' => 'pathao',
        ]);

        try {
            app(PathaoShippingProvider::class)->createShipment($order, $shipment);
            $this->fail('Expected duplicate booking rejection');
        } catch (DomainException $e) {
            $this->assertSame('duplicate_courier_booking', $e->errorCode());
        }
    }

    public function test_rate_limit_and_validation_errors_surface_domain_codes(): void
    {
        // max_attempts=1 so 429 surfaces immediately (retries covered in ShipLive1).
        config(['shopmind.shipping_providers.pathao.max_attempts' => 1]);

        Http::fake([
            'courier-api-sandbox.pathao.com/aladdin/api/v1/issue-token' => Http::response([
                'access_token' => 'tok_test',
                'expires_in' => 3600,
            ], 200),
            'courier-api-sandbox.pathao.com/aladdin/api/v1/orders/CONS-RL/info' => Http::sequence()
                ->push(['message' => 'Too Many Requests'], 429)
                ->push(['message' => 'Please fix the given errors', 'errors' => ['consignment_id' => ['invalid']]], 422),
        ]);

        $order = Order::factory()->create();
        $shipment = Shipment::query()->create([
            'shipment_number' => 'SHP-P4',
            'order_id' => $order->id,
            'warehouse_id' => $order->warehouse_id,
            'status' => 'shipped',
            'provider_shipment_id' => 'CONS-RL',
            'shipping_provider' => 'pathao',
        ]);

        try {
            app(PathaoShippingProvider::class)->fetchTracking($shipment);
            $this->fail('Expected rate limit');
        } catch (DomainException $e) {
            $this->assertSame('pathao_rate_limited', $e->errorCode());
        }

        try {
            app(PathaoShippingProvider::class)->fetchTracking($shipment);
            $this->fail('Expected validation failure');
        } catch (DomainException $e) {
            $this->assertSame('pathao_validation_failed', $e->errorCode());
        }
    }
}
