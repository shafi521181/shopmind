<?php

namespace Tests\Feature\Api\V1\Commerce;

use App\Enums\StaffRole;
use App\Models\InventoryBalance;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\User;
use App\Models\Warehouse;
use App\Support\Money;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FulfillmentFlowTest extends TestCase
{
    use RefreshDatabase;

    public function test_allocate_pick_pack_dispatch_and_partial_fulfillment(): void
    {
        $admin = User::factory()->staff(StaffRole::Manager)->create();
        $warehouse = Warehouse::factory()->create(['is_default' => true, 'status' => 'active']);
        $product = Product::factory()->create(['status' => 'published', 'published_at' => now()->subHour()]);
        $variant = ProductVariant::factory()->create([
            'product_id' => $product->id,
            'price_amount_minor' => Money::toMinor(500),
            'status' => 'active',
        ]);
        InventoryBalance::factory()->create([
            'warehouse_id' => $warehouse->id,
            'product_variant_id' => $variant->id,
            'on_hand' => 5,
        ]);

        $cart = $this->postJson('/api/v1/cart/items', [
            'product_variant_id' => $variant->id,
            'quantity' => 2,
        ])->assertOk();
        $token = $cart->headers->get('X-Cart-Token');
        $session = $this->withHeader('X-Cart-Token', $token)->postJson('/api/v1/checkout/sessions', [
            'email' => 'fulfill@example.com',
            'shipping_method_code' => 'standard',
            'payment_method_code' => 'cod',
            'idempotency_key' => 'fulfill-1',
            'shipping_address' => [
                'name' => 'Receiver',
                'phone' => '01700000006',
                'line1' => '6 Test Street',
                'district' => 'Dhaka',
                'division' => 'Dhaka',
            ],
        ])->assertCreated();

        $orderNumber = $this->postJson('/api/v1/checkout/sessions/'.$session->json('data.checkout_token').'/submit')
            ->assertCreated()
            ->json('data.order_number');

        $this->actingAs($admin);

        $this->postJson("/api/v1/staff/orders/{$orderNumber}/confirm")->assertOk()
            ->assertJsonPath('data.status', 'placed');

        $allocated = $this->postJson("/api/v1/staff/orders/{$orderNumber}/allocate")->assertOk();
        $orderItemId = $allocated->json('data.items.0.id');
        $this->assertSame(2, $allocated->json('data.items.0.quantity_allocated'));

        $pick = $this->postJson("/api/v1/staff/orders/{$orderNumber}/pick-tasks")->assertCreated();
        $pickTaskId = $pick->json('data.id');
        $lineId = $pick->json('data.lines.0.id');

        $this->postJson("/api/v1/staff/orders/pick-tasks/{$pickTaskId}/complete", [
            'picks' => [['pick_task_line_id' => $lineId, 'quantity_picked' => 2]],
        ])->assertOk()->assertJsonPath('data.status', 'completed');

        $shipment = $this->postJson("/api/v1/staff/orders/{$orderNumber}/pack", [
            'pick_task_id' => $pickTaskId,
            'carrier_code' => 'pathao',
            'packages' => [[
                'package_code' => 'PKG-1',
                'items' => [['order_item_id' => $orderItemId, 'quantity' => 2]],
            ]],
        ])->assertCreated();

        $shipmentId = $shipment->json('data.id');
        $this->postJson("/api/v1/staff/orders/shipments/{$shipmentId}/dispatch")
            ->assertOk()
            ->assertJsonPath('data.status', 'shipped');

        $balance = InventoryBalance::query()->first();
        $this->assertSame(3, $balance->on_hand);
        $this->assertSame(0, $balance->reserved);

        $this->getJson("/api/v1/staff/orders/{$orderNumber}")
            ->assertOk()
            ->assertJsonPath('data.fulfillment_status', 'fulfilled')
            ->assertJsonPath('data.shipping_status', 'shipped')
            ->assertJsonPath('data.items.0.quantity_shipped', 2);
    }
}
