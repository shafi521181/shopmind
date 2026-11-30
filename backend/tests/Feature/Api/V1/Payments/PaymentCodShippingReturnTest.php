<?php

namespace Tests\Feature\Api\V1\Payments;

use App\Enums\FulfillmentStatus;
use App\Enums\StaffRole;
use App\Models\CodCollection;
use App\Models\CustomerNotificationLog;
use App\Models\InventoryBalance;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\PaymentAttempt;
use App\Models\PaymentWebhookEvent;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\Shipment;
use App\Models\User;
use App\Models\Warehouse;
use App\Support\Money;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PaymentCodShippingReturnTest extends TestCase
{
    use RefreshDatabase;

    /**
     * @return array{order: Order, variant: ProductVariant, warehouse: Warehouse}
     */
    private function placeCodOrder(int $qty = 1): array
    {
        $warehouse = Warehouse::factory()->create(['is_default' => true, 'status' => 'active']);
        $product = Product::factory()->create(['status' => 'published', 'published_at' => now()->subHour()]);
        $variant = ProductVariant::factory()->create([
            'product_id' => $product->id,
            'price_amount_minor' => Money::toMinor(1000),
            'status' => 'active',
        ]);
        InventoryBalance::factory()->create([
            'warehouse_id' => $warehouse->id,
            'product_variant_id' => $variant->id,
            'on_hand' => 20,
        ]);

        $cart = $this->postJson('/api/v1/cart/items', [
            'product_variant_id' => $variant->id,
            'quantity' => $qty,
        ])->assertOk();
        $token = $cart->headers->get('X-Cart-Token');

        $session = $this->withHeader('X-Cart-Token', $token)->postJson('/api/v1/checkout/sessions', [
            'email' => 'buyer@example.com',
            'shipping_method_code' => 'standard',
            'payment_method_code' => 'cod',
            'idempotency_key' => 'p17-'.uniqid(),
            'shipping_address' => [
                'name' => 'Buyer',
                'phone' => '01700000010',
                'line1' => '10 Test Rd',
                'district' => 'Dhaka',
                'division' => 'Dhaka',
            ],
        ])->assertCreated();

        $orderNumber = $this->postJson('/api/v1/checkout/sessions/'.$session->json('data.checkout_token').'/submit')
            ->assertCreated()
            ->json('data.order_number');

        $order = Order::query()->where('order_number', $orderNumber)->firstOrFail();

        return compact('order', 'variant', 'warehouse');
    }

    public function test_sandbox_payment_webhook_is_idempotent_and_sanitizes_card_data(): void
    {
        ['order' => $order] = $this->placeCodOrder();
        // Switch to online-style attempt for webhook test
        $attempt = PaymentAttempt::query()->where('order_id', $order->id)->firstOrFail();
        $attempt->update([
            'provider' => 'sandbox',
            'method_code' => 'sandbox',
            'status' => 'requires_action',
            'is_sandbox' => true,
        ]);

        $payload = [
            'attempt_ref' => $attempt->attempt_ref,
            'event_id' => 'evt-sandbox-1',
            'result' => 'success',
            'txn_id' => 'txn-1',
            'amount_minor' => $attempt->amount_minor,
            'card_number' => '4111111111111111',
            'cvv' => '123',
        ];
        $raw = json_encode($payload);
        $secret = config('shopmind.payments.sandbox.webhook_secret');
        $signature = hash_hmac('sha256', $raw, $secret);

        $first = $this->call(
            'POST',
            '/api/v1/webhooks/payments/sandbox',
            [],
            [],
            [],
            [
                'CONTENT_TYPE' => 'application/json',
                'HTTP_X_SANDBOX_SIGNATURE' => $signature,
                'HTTP_ACCEPT' => 'application/json',
                'HTTP_ORIGIN' => 'http://127.0.0.1:3000',
            ],
            $raw,
        );
        $first->assertOk()->assertJsonPath('data.processing_status', 'processed');

        $second = $this->call(
            'POST',
            '/api/v1/webhooks/payments/sandbox',
            [],
            [],
            [],
            [
                'CONTENT_TYPE' => 'application/json',
                'HTTP_X_SANDBOX_SIGNATURE' => $signature,
                'HTTP_ACCEPT' => 'application/json',
                'HTTP_ORIGIN' => 'http://127.0.0.1:3000',
            ],
            $raw,
        );
        $second->assertOk();

        $this->assertSame(1, PaymentWebhookEvent::query()->count());
        $this->assertSame('paid', $order->fresh()->payment_status->value);
        $stored = $attempt->fresh()->provider_payload;
        $this->assertArrayNotHasKey('card_number', $stored);
        $this->assertArrayNotHasKey('cvv', $stored);
        $this->assertTrue($attempt->fresh()->is_sandbox);
    }

    public function test_invalid_webhook_signature_is_rejected(): void
    {
        $this->postJson('/api/v1/webhooks/payments/sandbox', [
            'attempt_ref' => 'missing',
            'result' => 'success',
            'event_id' => 'evt-bad',
        ], ['X-Sandbox-Signature' => 'nope'])
            ->assertStatus(401)
            ->assertJsonPath('code', 'invalid_webhook_signature');
    }

    public function test_cod_collection_independent_from_delivery_and_remittance(): void
    {
        $admin = User::factory()->staff(StaffRole::Manager)->create();
        ['order' => $order] = $this->placeCodOrder();

        $this->assertDatabaseHas('cod_collections', [
            'order_id' => $order->id,
            'collection_status' => 'due',
            'delivery_status' => 'pending',
        ]);

        $this->actingAs($admin);
        $collection = CodCollection::query()->where('order_id', $order->id)->firstOrFail();

        $this->postJson("/api/v1/staff/cod/collections/{$collection->id}/delivered")
            ->assertOk()
            ->assertJsonPath('data.delivery_status', 'delivered')
            ->assertJsonPath('data.collection_status', 'due');

        $this->assertSame('pending', $order->fresh()->payment_status->value);

        $this->postJson("/api/v1/staff/cod/collections/{$collection->id}/collect", [
            'amount_minor' => $collection->amount_due_minor,
            'courier_code' => 'pathao',
        ])->assertOk()
            ->assertJsonPath('data.collection_status', 'collected');

        $this->assertSame('paid', $order->fresh()->payment_status->value);
        $this->assertTrue(CustomerNotificationLog::query()->where('template_key', 'cod.collected')->exists());

        $remittance = $this->postJson('/api/v1/staff/cod/remittances', [
            'courier_code' => 'pathao',
            'collection_ids' => [$collection->id],
            'fee_amount_minor' => 500,
        ])->assertCreated()->json('data');

        $this->postJson('/api/v1/staff/cod/remittances/'.$remittance['id'].'/reconcile')
            ->assertOk()
            ->assertJsonPath('data.status', 'reconciled');

        $this->postJson('/api/v1/staff/cod/remittances', [
            'courier_code' => 'pathao',
            'collection_ids' => [$collection->id],
            'fee_amount_minor' => 0,
        ])->assertStatus(422)->assertJsonPath('code', 'duplicate_remittance');

        $this->postJson("/api/v1/staff/cod/collections/{$collection->id}/reverse", [
            'reason' => 'should be blocked',
        ])->assertStatus(422)->assertJsonPath('code', 'collection_remitted');
    }

    public function test_sandbox_shipping_tracking_is_labeled_fictional(): void
    {
        $admin = User::factory()->staff(StaffRole::Manager)->create();
        ['order' => $order] = $this->placeCodOrder();

        $shipment = Shipment::query()->create([
            'shipment_number' => 'SHP-TEST-1',
            'order_id' => $order->id,
            'warehouse_id' => $order->warehouse_id,
            'status' => 'packed',
            'packed_at' => now(),
            'is_sandbox' => true,
        ]);

        $this->actingAs($admin);
        $registered = $this->postJson("/api/v1/staff/shipments/{$shipment->id}/register")
            ->assertOk();

        $this->assertStringContainsString('Sandbox', (string) $registered->json('data.warning'));
        $this->assertTrue($registered->json('data.shipment.is_sandbox'));

        $synced = $this->postJson("/api/v1/staff/shipments/{$shipment->id}/sync-tracking")
            ->assertOk();

        $this->assertTrue($synced->json('data.tracking_is_fictional'));
        $descriptions = collect($synced->json('data.shipment.tracking_events'))->pluck('description')->implode(' ');
        $this->assertStringContainsString('FICTIONAL', $descriptions);
    }

    public function test_return_refund_flow_for_cod_order(): void
    {
        $admin = User::factory()->staff(StaffRole::Manager)->create();
        $customer = User::factory()->create();
        ['order' => $order] = $this->placeCodOrder(2);

        $order->update([
            'user_id' => $customer->id,
            'fulfillment_status' => FulfillmentStatus::Fulfilled,
        ]);
        $item = OrderItem::query()->where('order_id', $order->id)->firstOrFail();
        $item->update(['quantity_shipped' => 2]);

        $this->actingAs($customer);
        $return = $this->postJson('/api/v1/returns', [
            'order_number' => $order->order_number,
            'reason_code' => 'damaged',
            'items' => [['order_item_id' => $item->id, 'quantity' => 1]],
        ])->assertCreated()->json('data');

        $this->actingAs($admin);
        $id = $return['id'];
        $this->postJson("/api/v1/staff/returns/{$id}/authorize")->assertOk();
        $this->postJson("/api/v1/staff/returns/{$id}/receive")->assertOk();
        $this->postJson("/api/v1/staff/returns/{$id}/inspect", [
            'inspections' => [['result' => 'pass', 'notes' => 'OK to refund']],
        ])->assertOk();
        $this->postJson("/api/v1/staff/returns/{$id}/restock-decision", [
            'decision' => 'restock',
        ])->assertOk();
        $this->postJson("/api/v1/staff/returns/{$id}/approve-refund")->assertOk();

        $refund = $this->postJson("/api/v1/staff/returns/{$id}/execute-refund", [
            'idempotency_key' => 'refund-1',
        ])->assertCreated();

        $again = $this->postJson("/api/v1/staff/returns/{$id}/execute-refund", [
            'idempotency_key' => 'refund-1',
        ])->assertCreated();

        $this->assertSame($refund->json('data.refund_ref'), $again->json('data.refund_ref'));
        $this->assertSame('posted', $refund->json('data.status'));
        $this->assertSame('partially_refunded', $order->fresh()->payment_status->value);
        $this->assertTrue(CustomerNotificationLog::query()->where('template_key', 'refund.posted')->exists());
    }

    public function test_online_initiate_uses_sandbox_label(): void
    {
        $admin = User::factory()->staff(StaffRole::Manager)->create();
        ['order' => $order] = $this->placeCodOrder();
        $order->update(['payment_method_code' => 'sslcommerz']);

        $this->actingAs($admin);
        // Live SSL not configured → unavailable when forcing sslcommerz; use sandbox explicitly.
        $this->postJson("/api/v1/orders/{$order->order_number}/payments/initiate", [
            'provider' => 'sandbox',
            'simulate' => 'success',
        ])->assertCreated()
            ->assertJsonPath('data.is_sandbox', true)
            ->assertJsonPath('data.warning', 'This is a sandbox payment — not a real charge.');
    }

    public function test_serviceability_endpoint(): void
    {
        $this->getJson('/api/v1/shipping/serviceability?division=Dhaka&district=Dhaka')
            ->assertOk()
            ->assertJsonPath('data.serviceable', true)
            ->assertJsonStructure(['data' => ['rates', 'mode_label']]);
    }
}
