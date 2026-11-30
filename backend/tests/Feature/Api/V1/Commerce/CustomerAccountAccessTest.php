<?php

namespace Tests\Feature\Api\V1\Commerce;

use App\Enums\FulfillmentStatus;
use App\Enums\StaffRole;
use App\Models\InventoryBalance;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductReturn;
use App\Models\ProductVariant;
use App\Models\Refund;
use App\Models\User;
use App\Models\Warehouse;
use App\Support\Money;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CustomerAccountAccessTest extends TestCase
{
    use RefreshDatabase;

    public function test_customer_sees_only_owned_orders_and_real_status(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();
        $variant = ProductVariant::factory()->create();
        $owned = Order::factory()->create([
            'user_id' => $owner->id,
            'payment_status' => 'pending',
            'payment_method_code' => 'cod',
            'status' => 'placed',
        ]);
        OrderItem::query()->create([
            'order_id' => $owned->id,
            'product_variant_id' => $variant->id,
            'sku' => $variant->sku,
            'name_snapshot' => 'Owned item',
            'quantity' => 1,
            'unit_price_amount_minor' => 1000,
            'line_total_amount_minor' => 1000,
        ]);
        $foreign = Order::factory()->create(['user_id' => $other->id]);

        $this->getJson('/api/v1/customer/orders')->assertUnauthorized();

        $this->actingAs($owner)
            ->getJson('/api/v1/customer/orders/summary')
            ->assertOk()
            ->assertJsonPath('data.total', 1)
            ->assertJsonPath('data.pending', 1)
            ->assertJsonPath('data.delivered', 0);

        $this->actingAs($owner)
            ->getJson('/api/v1/customer/orders')
            ->assertOk()
            ->assertJsonPath('data.0.order_number', $owned->order_number)
            ->assertJsonPath('data.0.payment_status', 'pending')
            ->assertJsonMissingPath('data.0.shipping_address');

        $this->actingAs($owner)
            ->getJson('/api/v1/customer/orders/'.$owned->order_number)
            ->assertOk()
            ->assertJsonPath('data.status', 'placed')
            ->assertJsonPath('data.payment_status', 'pending')
            ->assertJsonPath('data.items.0.name', 'Owned item');

        $this->actingAs($other)
            ->getJson('/api/v1/customer/orders/'.$owned->order_number)
            ->assertNotFound();

        $this->actingAs($owner)
            ->getJson('/api/v1/customer/orders/'.$foreign->order_number)
            ->assertNotFound();

        $guest = Order::factory()->create(['user_id' => null]);
        $this->actingAs($owner)
            ->getJson('/api/v1/customer/orders/'.$guest->order_number)
            ->assertNotFound();
    }

    public function test_staff_cannot_use_customer_order_endpoints(): void
    {
        $staff = User::factory()->staff(StaffRole::Manager)->create();
        $order = Order::factory()->create();

        $this->actingAs($staff)
            ->getJson('/api/v1/customer/orders')
            ->assertForbidden()
            ->assertJsonPath('code', 'customer_required');

        $this->actingAs($staff)
            ->getJson('/api/v1/customer/orders/'.$order->order_number)
            ->assertForbidden();

        $this->actingAs($staff)
            ->getJson('/api/v1/customer/returns')
            ->assertForbidden();
    }

    public function test_guest_checkout_issues_a_token_and_tracking_hides_address(): void
    {
        ['variant' => $variant] = $this->seedSellableSku();

        $cart = $this->postJson('/api/v1/cart/items', [
            'product_variant_id' => $variant->id,
            'quantity' => 1,
        ])->assertOk();
        $cartToken = $cart->headers->get('X-Cart-Token');

        $started = $this->withHeader('X-Cart-Token', $cartToken)
            ->postJson('/api/v1/checkout/sessions', [
                'phone' => '01711112222',
                'shipping_method_code' => 'standard',
                'payment_method_code' => 'cod',
                'shipping_address' => [
                    'name' => 'Guest Buyer',
                    'phone' => '01711112222',
                    'line1' => 'Secret Road 9',
                    'district' => 'Dhaka',
                    'division' => 'Dhaka',
                ],
            ])->assertCreated();

        $submitted = $this->withHeader('X-Cart-Token', $cartToken)
            ->postJson('/api/v1/checkout/sessions/'.$started->json('data.checkout_token').'/submit')
            ->assertCreated();

        $plain = $submitted->json('data.guest_access_token');
        $number = $submitted->json('data.order_number');
        $this->assertIsString($plain);
        $this->assertNotSame('', $plain);

        $stored = Order::query()->where('order_number', $number)->firstOrFail();
        $this->assertNull($stored->user_id);
        $this->assertSame(hash('sha256', $plain), $stored->guest_access_token_hash);
        $this->assertNotSame($plain, $stored->guest_access_token_hash);
        $this->assertSame('pending', $stored->payment_status->value);

        $tracked = $this->postJson('/api/v1/orders/track', [
            'order_number' => $number,
            'access_token' => $plain,
        ])->assertOk()
            ->assertJsonPath('data.order_number', $number)
            ->assertJsonPath('data.payment_status', 'pending')
            ->assertJsonPath('data.status', 'placed')
            ->assertJsonMissingPath('data.shipping_address')
            ->assertJsonMissingPath('data.guest_email');

        $this->assertStringNotContainsString('Secret Road 9', $tracked->getContent());
        $this->assertStringNotContainsString('01711112222', $tracked->getContent());
        $this->assertStringNotContainsString($plain, $tracked->getContent());

        $this->postJson('/api/v1/orders/track', [
            'order_number' => $number,
            'phone' => '01711112222',
        ])->assertOk()->assertJsonPath('data.order_number', $number);

        $this->postJson('/api/v1/orders/track', [
            'order_number' => $number,
        ])->assertNotFound()->assertJsonPath('code', 'not_found');

        $this->postJson('/api/v1/orders/track', [
            'order_number' => $number,
            'access_token' => 'wrong-token',
            'phone' => '01700000000',
        ])->assertNotFound();
    }

    public function test_guest_tracking_rejects_customer_orders_and_bad_credentials(): void
    {
        $customer = User::factory()->create();
        $order = Order::factory()->create([
            'user_id' => $customer->id,
            'shipping_address_snapshot' => [
                'name' => 'Customer',
                'phone' => '01733334444',
                'line1' => 'Private Lane',
                'district' => 'Dhaka',
                'division' => 'Dhaka',
            ],
        ]);

        $this->postJson('/api/v1/orders/track', [
            'order_number' => $order->order_number,
            'phone' => '01733334444',
        ])->assertNotFound();

        $this->postJson('/api/v1/orders/track', [
            'order_number' => 'ORD-DOES-NOT-EXIST',
            'phone' => '01733334444',
        ])->assertNotFound()
            ->assertJsonPath('message', 'Order could not be verified.');
    }

    public function test_guest_tracking_is_rate_limited(): void
    {
        for ($i = 0; $i < 8; $i++) {
            $this->postJson('/api/v1/orders/track', [
                'order_number' => 'ORD-RATE-'.$i,
                'phone' => '01700000000',
            ])->assertNotFound();
        }

        $this->postJson('/api/v1/orders/track', [
            'order_number' => 'ORD-RATE-FINAL',
            'phone' => '01700000000',
        ])->assertStatus(429);
    }

    public function test_return_eligibility_duplicate_quantity_and_refund_status(): void
    {
        $customer = User::factory()->create();
        $variant = ProductVariant::factory()->create();
        $order = Order::factory()->create([
            'user_id' => $customer->id,
            'fulfillment_status' => FulfillmentStatus::Fulfilled,
            'placed_at' => now(),
        ]);
        $item = OrderItem::query()->create([
            'order_id' => $order->id,
            'product_variant_id' => $variant->id,
            'sku' => $variant->sku,
            'name_snapshot' => 'Returnable item',
            'quantity' => 2,
            'quantity_shipped' => 1,
            'quantity_cancelled' => 0,
            'unit_price_amount_minor' => 1000,
            'line_total_amount_minor' => 2000,
        ]);

        $unfulfilled = Order::factory()->create([
            'user_id' => $customer->id,
            'fulfillment_status' => FulfillmentStatus::Unfulfilled,
        ]);
        $blocked = OrderItem::query()->create([
            'order_id' => $unfulfilled->id,
            'product_variant_id' => $variant->id,
            'sku' => $variant->sku,
            'name_snapshot' => 'Not shipped',
            'quantity' => 1,
            'quantity_shipped' => 0,
            'unit_price_amount_minor' => 1000,
            'line_total_amount_minor' => 1000,
        ]);

        $this->actingAs($customer)
            ->postJson('/api/v1/returns', [
                'order_number' => $unfulfilled->order_number,
                'reason_code' => 'changed_mind',
                'items' => [['order_item_id' => $blocked->id, 'quantity' => 1]],
            ])->assertStatus(422)
            ->assertJsonPath('code', 'return_ineligible');

        $created = $this->actingAs($customer)
            ->postJson('/api/v1/returns', [
                'order_number' => $order->order_number,
                'reason_code' => 'damaged',
                'customer_note' => 'Seam split',
                'items' => [['order_item_id' => $item->id, 'quantity' => 1]],
            ])->assertCreated();

        $this->actingAs($customer)
            ->postJson('/api/v1/returns', [
                'order_number' => $order->order_number,
                'reason_code' => 'damaged',
                'items' => [['order_item_id' => $item->id, 'quantity' => 1]],
            ])->assertStatus(422)
            ->assertJsonPath('code', 'invalid_return_qty');

        $returnId = $created->json('data.id');
        Refund::query()->create([
            'refund_ref' => 'RF-TEST-1',
            'order_id' => $order->id,
            'return_id' => $returnId,
            'status' => 'pending',
            'currency_code' => 'BDT',
            'amount_minor' => 1000,
        ]);

        $this->actingAs($customer)
            ->getJson('/api/v1/customer/returns')
            ->assertOk()
            ->assertJsonPath('data.0.order_number', $order->order_number)
            ->assertJsonPath('data.0.status', 'requested')
            ->assertJsonPath('data.0.refunds.0.status', 'pending');

        $this->assertNotSame('posted', ProductReturn::query()->findOrFail($returnId)->refunds()->value('status'));
    }

    /**
     * @return array{warehouse: Warehouse, variant: ProductVariant}
     */
    private function seedSellableSku(): array
    {
        $warehouse = Warehouse::factory()->create(['code' => 'WH-MAIN', 'is_default' => true, 'status' => 'active']);
        $product = Product::factory()->create(['status' => 'published', 'published_at' => now()->subHour()]);
        $variant = ProductVariant::factory()->create([
            'product_id' => $product->id,
            'sku' => 'SKU-SF3-1',
            'price_amount_minor' => Money::toMinor(1000),
            'status' => 'active',
            'is_default' => true,
        ]);
        InventoryBalance::factory()->create([
            'warehouse_id' => $warehouse->id,
            'product_variant_id' => $variant->id,
            'on_hand' => 5,
            'reserved' => 0,
        ]);

        return ['warehouse' => $warehouse, 'variant' => $variant];
    }
}
