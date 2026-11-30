<?php

namespace Tests\Feature\Api\V1\Tracking;

use App\Enums\PaymentStatus;
use App\Enums\StaffRole;
use App\Models\ConsentRecord;
use App\Models\InventoryBalance;
use App\Models\Order;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\TrackingDeliveryLog;
use App\Models\User;
use App\Models\Warehouse;
use App\Services\Tracking\PurchaseTrackingService;
use App\Services\Tracking\TrackingPayloadBuilder;
use App\Support\Money;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class Track1MeasurementTest extends TestCase
{
    use RefreshDatabase;

    private User $customer;

    private ProductVariant $variant;

    protected function setUp(): void
    {
        parent::setUp();

        Warehouse::factory()->create(['code' => 'WH-TRK', 'is_default' => true, 'status' => 'active']);
        $this->customer = User::factory()->create();
        $product = Product::factory()->create([
            'status' => 'published',
            'published_at' => now()->subHour(),
        ]);
        $this->variant = ProductVariant::factory()->create([
            'product_id' => $product->id,
            'sku' => 'TRK-1',
            'price_amount_minor' => Money::toMinor(1500),
            'status' => 'active',
            'is_default' => true,
        ]);
        InventoryBalance::factory()->create([
            'warehouse_id' => Warehouse::query()->value('id'),
            'product_variant_id' => $this->variant->id,
            'on_hand' => 20,
            'reserved' => 0,
        ]);
    }

    public function test_public_config_never_exposes_secrets(): void
    {
        config([
            'shopmind.tracking.ga4.measurement_id' => 'G-TEST123',
            'shopmind.tracking.ga4.api_secret' => 'super-secret',
            'shopmind.tracking.meta.pixel_id' => '999',
            'shopmind.tracking.meta.access_token' => 'EAAB-secret',
        ]);

        $payload = $this->getJson('/api/v1/tracking/config')->assertOk()->json('data');
        $encoded = json_encode($payload);
        $this->assertStringNotContainsString('super-secret', $encoded);
        $this->assertStringNotContainsString('EAAB-secret', $encoded);
        $this->assertSame('G-TEST123', $payload['ga4']['measurement_id']);
        $this->assertSame('999', $payload['meta']['pixel_id']);
    }

    public function test_browser_events_respect_consent_and_share_event_id(): void
    {
        $denied = $this->postJson('/api/v1/tracking/events', [
            'event_name' => 'view_item',
            'analytics_consent' => false,
            'advertising_consent' => false,
            'items' => [['item_id' => 'TRK-1', 'item_name' => 'Widget', 'quantity' => 1, 'price' => 15]],
        ])->assertOk()->json('data');

        $this->assertSame('skipped', $denied['server_ack']['ga4']['status']);
        $this->assertSame('consent_analytics_required', $denied['server_ack']['ga4']['skip_reason']);
        $this->assertSame('skipped', $denied['server_ack']['meta']['status']);

        $ok = $this->postJson('/api/v1/tracking/events', [
            'event_name' => 'add_to_cart',
            'analytics_consent' => true,
            'advertising_consent' => true,
            'event_id' => 'shared-browser-1',
            'items' => [['item_id' => 'TRK-1', 'quantity' => 2, 'price' => 15]],
            'value' => 30,
            'currency' => 'BDT',
        ])->assertOk()->json('data');

        $this->assertSame('shared-browser-1', $ok['event_id']);
        $this->assertSame('shared-browser-1', $ok['browser']['meta']['event_id']);
        $this->assertSame('sent', $ok['server_ack']['ga4']['status']);
        $this->assertSame('sent', $ok['server_ack']['meta']['status']);
        $this->assertSame('AddToCart', $ok['browser']['meta']['event_name']);
    }

    public function test_cod_purchase_emits_once_with_shared_event_id_and_consent(): void
    {
        ConsentRecord::query()->create([
            'user_id' => $this->customer->id,
            'purpose' => 'analytics',
            'status' => 'granted',
            'source' => 'test',
            'captured_at' => now(),
        ]);
        ConsentRecord::query()->create([
            'user_id' => $this->customer->id,
            'purpose' => 'advertising',
            'status' => 'granted',
            'source' => 'test',
            'captured_at' => now(),
        ]);

        $this->actingAs($this->customer);
        $this->postJson('/api/v1/cart/items', [
            'product_variant_id' => $this->variant->id,
            'quantity' => 1,
        ])->assertOk();

        $session = $this->postJson('/api/v1/checkout/sessions', [
            'email' => $this->customer->email,
            'shipping_method_code' => 'standard',
            'payment_method_code' => 'cod',
            'analytics_consent' => true,
            'advertising_consent' => true,
            'idempotency_key' => 'trk-cod-1',
            'shipping_address' => [
                'name' => 'Buyer',
                'phone' => '01700000001',
                'line1' => '1 Test St',
                'district' => 'Dhaka',
                'division' => 'Dhaka',
            ],
        ])->assertCreated()->json('data');

        $orderPayload = $this->postJson('/api/v1/checkout/sessions/'.$session['checkout_token'].'/submit')
            ->assertCreated()
            ->json('data');

        $order = Order::query()->where('order_number', $orderPayload['order_number'])->firstOrFail();
        $eventId = app(TrackingPayloadBuilder::class)->purchaseEventId($order);

        $logs = TrackingDeliveryLog::query()->where('event_id', $eventId)->get();
        $this->assertCount(2, $logs);
        $this->assertTrue($logs->contains(fn ($l) => $l->channel === 'ga4' && $l->status === 'sent'));
        $this->assertTrue($logs->contains(fn ($l) => $l->channel === 'meta_capi' && $l->status === 'sent'));

        // Idempotent re-emit
        app(PurchaseTrackingService::class)->emitIfEligible($order->fresh(['items', 'user']), 'cod_confirmed');
        $this->assertSame(2, TrackingDeliveryLog::query()->where('event_id', $eventId)->count());

        // Online capture trigger must not fire for COD
        app(PurchaseTrackingService::class)->emitIfEligible($order->fresh(['items', 'user']), 'payment_captured');
        $this->assertSame(2, TrackingDeliveryLog::query()->where('event_id', $eventId)->count());

        $metaPayload = TrackingDeliveryLog::query()->where('channel', 'meta_capi')->where('event_id', $eventId)->value('payload_sanitized');
        $encoded = json_encode($metaPayload);
        $this->assertStringNotContainsString($this->customer->email, $encoded);
        $this->assertStringNotContainsString('01700000001', $encoded);
    }

    public function test_purchase_skipped_without_consent_and_admin_rbac(): void
    {
        $this->actingAs($this->customer);
        $this->postJson('/api/v1/cart/items', [
            'product_variant_id' => $this->variant->id,
            'quantity' => 1,
        ])->assertOk();
        $session = $this->postJson('/api/v1/checkout/sessions', [
            'email' => $this->customer->email,
            'shipping_method_code' => 'standard',
            'payment_method_code' => 'cod',
            'analytics_consent' => false,
            'advertising_consent' => false,
            'idempotency_key' => 'trk-cod-deny',
            'shipping_address' => [
                'name' => 'Buyer',
                'phone' => '01700000002',
                'line1' => '2 Test St',
                'district' => 'Dhaka',
                'division' => 'Dhaka',
            ],
        ])->assertCreated()->json('data');
        $this->postJson('/api/v1/checkout/sessions/'.$session['checkout_token'].'/submit')->assertCreated();

        $this->assertTrue(
            TrackingDeliveryLog::query()->where('status', 'skipped')->where('skip_reason', 'consent_analytics_required')->exists()
        );
        $this->assertTrue(
            TrackingDeliveryLog::query()->where('status', 'skipped')->where('skip_reason', 'consent_advertising_required')->exists()
        );

        $this->actingAs($this->customer);
        $this->getJson('/api/v1/staff/tracking/settings')->assertForbidden();

        $admin = User::factory()->staff(StaffRole::Admin)->create();
        $this->actingAs($admin);
        $overview = $this->getJson('/api/v1/staff/tracking/settings')->assertOk()->json('data');
        $this->assertTrue($overview['transport_is_mock']);
        $this->assertContains('GA4_API_SECRET', $overview['credential_env_names']);
        $this->assertArrayNotHasKey('access_token', $overview['channels'][1] ?? []);
        $this->assertArrayNotHasKey('api_secret', $overview['channels'][0] ?? []);
    }

    public function test_online_purchase_requires_paid_status(): void
    {
        $order = Order::query()->create([
            'order_number' => 'ORD-TRK-ONLINE',
            'idempotency_key' => 'trk-online-1',
            'user_id' => $this->customer->id,
            'channel' => 'storefront',
            'status' => 'placed',
            'payment_status' => PaymentStatus::Pending,
            'fulfillment_status' => 'unfulfilled',
            'shipping_status' => 'pending',
            'currency_code' => 'BDT',
            'subtotal_amount_minor' => Money::toMinor(1500),
            'shipping_amount_minor' => 0,
            'discount_amount_minor' => 0,
            'tax_amount_minor' => 0,
            'total_amount_minor' => Money::toMinor(1500),
            'payment_method_code' => 'sandbox',
            'shipping_address_snapshot' => [
                'name' => 'Buyer',
                'phone' => '01700000009',
                'line1' => '9 Test St',
                'district' => 'Dhaka',
                'division' => 'Dhaka',
            ],
            'placed_at' => now(),
        ]);

        ConsentRecord::query()->create([
            'user_id' => $this->customer->id,
            'purpose' => 'analytics',
            'status' => 'granted',
            'source' => 'test',
            'captured_at' => now(),
        ]);
        ConsentRecord::query()->create([
            'user_id' => $this->customer->id,
            'purpose' => 'advertising',
            'status' => 'granted',
            'source' => 'test',
            'captured_at' => now(),
        ]);

        $svc = app(PurchaseTrackingService::class);
        $this->assertSame([], $svc->emitIfEligible($order->fresh(['items', 'user']), 'payment_captured'));

        $order->payment_status = PaymentStatus::Paid;
        $order->save();
        $logs = $svc->emitIfEligible($order->fresh(['items', 'user']), 'payment_captured');
        $this->assertNotEmpty($logs);
        $this->assertSame('sent', $logs[0]->status);
    }
}
