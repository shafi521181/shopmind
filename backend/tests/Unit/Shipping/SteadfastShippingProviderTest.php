<?php

namespace Tests\Unit\Shipping;

use App\Exceptions\DomainException;
use App\Models\Order;
use App\Models\Shipment;
use App\Services\Shipping\Providers\Pathao\PathaoShippingProvider;
use App\Services\Shipping\Providers\SandboxShippingProvider;
use App\Services\Shipping\Providers\Steadfast\SteadfastShippingProvider;
use App\Services\Shipping\ShippingProviderManager;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class SteadfastShippingProviderTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config([
            'shopmind.shipping_providers.default' => 'sandbox',
            'shopmind.shipping_providers.live_calls_authorized' => false,
            'shopmind.shipping_providers.steadfast.live_calls_authorized' => true,
            'shopmind.shipping_providers.steadfast.enabled' => true,
            'shopmind.shipping_providers.steadfast.api_key' => 'sf-key',
            'shopmind.shipping_providers.steadfast.secret_key' => 'sf-secret',
            'shopmind.shipping_providers.steadfast.sandbox' => true,
            'shopmind.shipping_providers.steadfast.base_url' => 'https://portal.packzy.com/api/v1',
            'shopmind.shipping_providers.steadfast.retry_backoff_ms' => [0, 0, 0],
            'shopmind.shipping_providers.pathao.enabled' => true,
            'shopmind.shipping_providers.pathao.client_id' => 'cid',
            'shopmind.shipping_providers.pathao.client_secret' => 'csecret',
            'shopmind.shipping_providers.pathao.username' => 'merchant@example.com',
            'shopmind.shipping_providers.pathao.password' => 'secret',
        ]);
    }

    public function test_manager_selects_steadfast_when_credentials_ready(): void
    {
        $driver = app(ShippingProviderManager::class)->driver('steadfast');
        $this->assertInstanceOf(SteadfastShippingProvider::class, $driver);
        $this->assertSame('steadfast', $driver->code());
        $this->assertTrue($driver->isSandbox());
    }

    public function test_manager_keeps_sandbox_default_and_pathao_still_selectable(): void
    {
        $this->assertInstanceOf(SandboxShippingProvider::class, app(ShippingProviderManager::class)->driver());
        $this->assertInstanceOf(PathaoShippingProvider::class, app(ShippingProviderManager::class)->driver('pathao'));
    }

    public function test_manager_rejects_steadfast_without_credentials(): void
    {
        config(['shopmind.shipping_providers.steadfast.enabled' => false]);

        try {
            app(ShippingProviderManager::class)->driver('steadfast');
            $this->fail('Steadfast should be unavailable without credentials');
        } catch (DomainException $e) {
            $this->assertSame('shipping_provider_unavailable', $e->errorCode());
            $this->assertSame(503, $e->status());
        }
    }

    public function test_create_shipment_uses_documented_create_order_endpoint(): void
    {
        Http::fake([
            'portal.packzy.com/api/v1/create_order' => Http::response([
                'status' => 200,
                'message' => 'Consignment has been created successfully.',
                'consignment' => [
                    'consignment_id' => 131822154,
                    'invoice' => 'ORD-SF-1',
                    'tracking_code' => '7DB724A65D4',
                    'status' => 'in_review',
                    'cod_amount' => 1200,
                ],
            ], 200),
        ]);

        $order = Order::factory()->create([
            'order_number' => 'ORD-SF-1',
            'payment_method_code' => 'cod',
            'total_amount_minor' => 120000,
            'shipping_address_snapshot' => [
                'name' => 'Badrul Hasan',
                'phone' => '+8801309055966',
                'line1' => 'Dhanmondi, Zigatola',
                'district' => 'Dhaka',
                'division' => 'Dhaka',
            ],
        ]);
        $shipment = Shipment::query()->create([
            'shipment_number' => 'SHP-SF-1',
            'order_id' => $order->id,
            'warehouse_id' => $order->warehouse_id,
            'status' => 'packed',
            'packed_at' => now(),
        ]);

        $result = app(SteadfastShippingProvider::class)->createShipment($order, $shipment);

        $this->assertSame('131822154', $result['provider_shipment_id']);
        $this->assertSame('7DB724A65D4', $result['tracking_number']);
        $this->assertTrue($result['meta']['sandbox']);

        Http::assertSent(function ($request) {
            return $request->url() === 'https://portal.packzy.com/api/v1/create_order'
                && $request['invoice'] === 'ORD-SF-1'
                && $request['recipient_phone'] === '01309055966'
                && $request['cod_amount'] === 1200
                && $request->hasHeader('api-key', 'sf-key')
                && $request->hasHeader('secret-key', 'sf-secret');
        });
    }

    public function test_fetch_tracking_maps_delivery_status(): void
    {
        Http::fake([
            'portal.packzy.com/api/v1/status_by_cid/131822154' => Http::response([
                'status' => 200,
                'delivery_status' => 'partial_delivered',
            ], 200),
        ]);

        $order = Order::factory()->create();
        $shipment = Shipment::query()->create([
            'shipment_number' => 'SHP-SF-2',
            'order_id' => $order->id,
            'warehouse_id' => $order->warehouse_id,
            'status' => 'shipped',
            'provider_shipment_id' => '131822154',
            'shipping_provider' => 'steadfast',
        ]);

        $events = app(SteadfastShippingProvider::class)->fetchTracking($shipment);
        $this->assertSame('partial_delivery', $events[0]['status_code']);
        $this->assertStringContainsString('Steadfast:', $events[0]['description']);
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
            'shipment_number' => 'SHP-SF-3',
            'order_id' => $order->id,
            'warehouse_id' => $order->warehouse_id,
            'status' => 'packed',
            'provider_shipment_id' => 'EXISTING',
            'shipping_provider' => 'steadfast',
        ]);

        try {
            app(SteadfastShippingProvider::class)->createShipment($order, $shipment);
            $this->fail('Expected duplicate booking rejection');
        } catch (DomainException $e) {
            $this->assertSame('duplicate_courier_booking', $e->errorCode());
        }
    }

    public function test_auth_timeout_and_rate_limit_errors_surface_domain_codes(): void
    {
        config(['shopmind.shipping_providers.steadfast.max_attempts' => 1]);

        Http::fake([
            'portal.packzy.com/api/v1/status_by_cid/1' => Http::response(['message' => 'Unauthorized'], 401),
            'portal.packzy.com/api/v1/status_by_cid/2' => Http::response(['message' => 'Too Many Requests'], 429),
        ]);

        $order = Order::factory()->create();
        $shipmentAuth = Shipment::query()->create([
            'shipment_number' => 'SHP-SF-4',
            'order_id' => $order->id,
            'warehouse_id' => $order->warehouse_id,
            'status' => 'shipped',
            'provider_shipment_id' => '1',
            'shipping_provider' => 'steadfast',
        ]);
        $shipmentRate = Shipment::query()->create([
            'shipment_number' => 'SHP-SF-5',
            'order_id' => $order->id,
            'warehouse_id' => $order->warehouse_id,
            'status' => 'shipped',
            'provider_shipment_id' => '2',
            'shipping_provider' => 'steadfast',
        ]);

        try {
            app(SteadfastShippingProvider::class)->fetchTracking($shipmentAuth);
            $this->fail('Expected auth failure');
        } catch (DomainException $e) {
            $this->assertSame('steadfast_auth_failed', $e->errorCode());
        }

        try {
            app(SteadfastShippingProvider::class)->fetchTracking($shipmentRate);
            $this->fail('Expected rate limit');
        } catch (DomainException $e) {
            $this->assertSame('steadfast_rate_limited', $e->errorCode());
        }
    }
}
