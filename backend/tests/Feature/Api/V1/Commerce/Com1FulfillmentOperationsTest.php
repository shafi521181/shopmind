<?php

namespace Tests\Feature\Api\V1\Commerce;

use App\Enums\StaffRole;
use App\Models\InventoryBalance;
use App\Models\Order;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\User;
use App\Models\Warehouse;
use App\Support\Money;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class Com1FulfillmentOperationsTest extends TestCase
{
    use RefreshDatabase;

    public function test_confirmation_records_staff_and_rejects_cancelled_orders(): void
    {
        [$admin, $orderNumber] = $this->placeCodOrder();

        $this->actingAs($admin);
        $confirmed = $this->postJson("/api/v1/staff/orders/{$orderNumber}/confirm")->assertOk();
        $this->assertNotNull($confirmed->json('data.confirmed_at'));
        $this->assertSame($admin->id, $confirmed->json('data.confirmed_by'));
        $this->assertSame('placed', $confirmed->json('data.status'));

        $this->postJson("/api/v1/staff/orders/{$orderNumber}/confirm")->assertOk();

        $cancelled = $this->placeCodOrder()[1];
        $this->actingAs($admin);
        $this->postJson("/api/v1/staff/orders/{$cancelled}/cancel", ['reason' => 'changed_mind'])->assertOk();
        $this->postJson("/api/v1/staff/orders/{$cancelled}/confirm")
            ->assertStatus(422)
            ->assertJsonPath('code', 'invalid_order_state');
    }

    public function test_allocation_requires_confirmation_and_rejects_a_second_allocation(): void
    {
        [$admin, $orderNumber] = $this->placeCodOrder();
        $this->actingAs($admin);

        $this->postJson("/api/v1/staff/orders/{$orderNumber}/allocate")
            ->assertStatus(422)
            ->assertJsonPath('code', 'order_not_confirmed');

        $this->postJson("/api/v1/staff/orders/{$orderNumber}/confirm")->assertOk();
        $allocated = $this->postJson("/api/v1/staff/orders/{$orderNumber}/allocate")->assertOk();
        $this->assertSame(1, $allocated->json('data.items.0.quantity_allocated'));
        $this->assertSame(1, $allocated->json('data.items.0.quantity_reserved'));

        $this->postJson("/api/v1/staff/orders/{$orderNumber}/allocate")
            ->assertStatus(422)
            ->assertJsonPath('code', 'nothing_to_allocate');
        $this->assertSame(1, Order::query()->where('order_number', $orderNumber)->firstOrFail()->items()->value('quantity_allocated'));
    }

    public function test_partial_pick_is_rejected_and_full_flow_moves_stock_once(): void
    {
        [$admin, $orderNumber] = $this->placeCodOrder();
        $this->actingAs($admin);
        $this->postJson("/api/v1/staff/orders/{$orderNumber}/confirm")->assertOk();
        $itemId = $this->postJson("/api/v1/staff/orders/{$orderNumber}/allocate")->assertOk()->json('data.items.0.id');
        $pick = $this->postJson("/api/v1/staff/orders/{$orderNumber}/pick-tasks")->assertCreated();
        $taskId = $pick->json('data.id');
        $lineId = $pick->json('data.lines.0.id');

        $this->postJson("/api/v1/staff/orders/pick-tasks/{$taskId}/complete", [
            'picks' => [['pick_task_line_id' => $lineId, 'quantity_picked' => 0]],
        ])->assertStatus(422)->assertJsonPath('code', 'partial_fulfillment_unsupported');

        $this->postJson("/api/v1/staff/orders/pick-tasks/{$taskId}/start")->assertOk()
            ->assertJsonPath('data.status', 'in_progress');
        $this->postJson("/api/v1/staff/orders/pick-tasks/{$taskId}/complete", [
            'picks' => [['pick_task_line_id' => $lineId, 'quantity_picked' => 1]],
        ])->assertOk()->assertJsonPath('data.status', 'completed');

        $shipmentId = $this->postJson("/api/v1/staff/orders/{$orderNumber}/pack", [
            'pick_task_id' => $taskId,
            'carrier_code' => 'manual',
            'packages' => [[
                'package_code' => 'PKG-COM1',
                'weight_grams' => 250,
                'items' => [['order_item_id' => $itemId, 'quantity' => 1]],
            ]],
        ])->assertCreated()->json('data.id');

        $this->postJson("/api/v1/staff/orders/shipments/{$shipmentId}/dispatch", [
            'tracking_number' => 'MANUAL-COM1-1',
        ])->assertOk()
            ->assertJsonPath('data.tracking_number', 'MANUAL-COM1-1')
            ->assertJsonPath('data.tracking_url', null);

        $balance = InventoryBalance::query()->firstOrFail();
        $this->assertSame(4, $balance->on_hand);
        $this->assertSame(0, $balance->reserved);

        $this->postJson("/api/v1/staff/orders/shipments/{$shipmentId}/dispatch")->assertOk();
        $this->assertSame(4, InventoryBalance::query()->value('on_hand'));

        $this->postJson("/api/v1/staff/orders/shipments/{$shipmentId}/deliver", [
            'note' => 'Handed to recipient',
        ])->assertOk();

        $this->getJson("/api/v1/staff/orders/{$orderNumber}")
            ->assertOk()
            ->assertJsonPath('data.status', 'delivered')
            ->assertJsonPath('data.payment_status', 'pending');
    }

    public function test_dispatch_is_blocked_when_on_hand_cannot_cover_the_reservation(): void
    {
        [$admin, $orderNumber] = $this->placeCodOrder();
        $this->actingAs($admin);
        $this->fulfillUntilPacked($orderNumber);
        InventoryBalance::query()->update(['on_hand' => 0]);

        $shipmentId = Order::query()->where('order_number', $orderNumber)->firstOrFail()->shipments()->value('id');
        $this->postJson("/api/v1/staff/orders/shipments/{$shipmentId}/dispatch")
            ->assertStatus(422)
            ->assertJsonPath('code', 'fulfillment_blocked');
        $this->assertSame(1, InventoryBalance::query()->value('reserved'));
    }

    public function test_cod_collection_is_required_for_paid_and_cannot_be_duplicated(): void
    {
        [$admin, $orderNumber] = $this->placeCodOrder();
        $support = User::factory()->staff(StaffRole::Support)->create();
        $this->actingAs($admin);
        $this->fulfillUntilDelivered($orderNumber);

        $this->postJson("/api/v1/staff/orders/{$orderNumber}/payment-status", [
            'payment_status' => 'paid',
            'note' => 'delivered',
        ])->assertStatus(422)->assertJsonPath('code', 'cod_collection_required');

        $collection = $this->getJson("/api/v1/staff/cod/orders/{$orderNumber}")->assertOk()->json('data');
        $this->postJson("/api/v1/staff/cod/collections/{$collection['id']}/collect", [
            'amount_minor' => $collection['amount_due_minor'],
            'courier_code' => 'TEST-COURIER',
        ])->assertOk()->assertJsonPath('data.collection_status', 'collected');

        $this->assertSame('paid', Order::query()->where('order_number', $orderNumber)->firstOrFail()->payment_status->value);

        $this->postJson("/api/v1/staff/cod/collections/{$collection['id']}/collect", [
            'amount_minor' => 1,
            'courier_code' => 'TEST-COURIER',
        ])->assertStatus(422)->assertJsonPath('code', 'duplicate_collection');

        $this->actingAs($support);
        $this->postJson("/api/v1/staff/cod/collections/{$collection['id']}/reverse", [
            'reason' => 'support should not reverse',
        ])->assertForbidden();

        $this->actingAs($admin);
        $this->postJson("/api/v1/staff/cod/collections/{$collection['id']}/reverse", [
            'reason' => 'test correction',
        ])->assertOk()->assertJsonPath('data.collection_status', 'due');
        $this->assertSame('pending', Order::query()->where('order_number', $orderNumber)->firstOrFail()->payment_status->value);
    }

    public function test_cancellation_releases_the_reservation_and_customer_cannot_confirm(): void
    {
        $customer = User::factory()->create();
        [$admin, $orderNumber] = $this->placeCodOrder($customer);
        $this->actingAs($customer);
        $this->postJson("/api/v1/staff/orders/{$orderNumber}/confirm")->assertForbidden();

        $this->actingAs($admin);
        $this->postJson("/api/v1/staff/orders/{$orderNumber}/confirm")->assertOk();
        $this->assertSame(1, InventoryBalance::query()->value('reserved'));

        $this->actingAs($customer);
        $this->postJson("/api/v1/customer/orders/{$orderNumber}/cancel", ['reason' => 'changed_mind'])->assertOk();
        $this->assertSame(0, InventoryBalance::query()->value('reserved'));
        $this->assertSame(5, InventoryBalance::query()->value('on_hand'));
    }

    public function test_returns_require_a_shipped_quantity_and_do_not_capture_pending_cod(): void
    {
        $customer = User::factory()->create();
        [$admin, $orderNumber] = $this->placeCodOrder($customer);
        $this->actingAs($customer);
        $itemId = Order::query()->where('order_number', $orderNumber)->firstOrFail()->items()->value('id');
        $this->postJson('/api/v1/returns', [
            'order_number' => $orderNumber,
            'reason_code' => 'changed_mind',
            'items' => [['order_item_id' => $itemId, 'quantity' => 1]],
        ])->assertStatus(422);

        $this->actingAs($admin);
        $this->fulfillUntilDelivered($orderNumber);
        $this->actingAs($customer);
        $this->postJson('/api/v1/returns', [
            'order_number' => $orderNumber,
            'reason_code' => 'changed_mind',
            'items' => [['order_item_id' => $itemId, 'quantity' => 1]],
        ])->assertCreated();
        $this->assertSame('pending', Order::query()->where('order_number', $orderNumber)->firstOrFail()->payment_status->value);
    }

    public function test_confirmed_queue_uses_the_confirmation_timestamp(): void
    {
        [$admin, $orderNumber] = $this->placeCodOrder();
        $this->actingAs($admin);
        $this->getJson('/api/v1/staff/orders?queue=placed&q='.$orderNumber)
            ->assertOk()
            ->assertJsonPath('data.0.order_number', $orderNumber);

        $this->postJson("/api/v1/staff/orders/{$orderNumber}/confirm")->assertOk();
        $this->getJson('/api/v1/staff/orders?queue=confirmed&q='.$orderNumber)
            ->assertOk()
            ->assertJsonPath('data.0.order_number', $orderNumber)
            ->assertJsonPath('data.0.payment_method_code', 'cod');
        $this->getJson('/api/v1/staff/orders?queue=placed&q='.$orderNumber)
            ->assertOk()
            ->assertJsonCount(0, 'data');
    }

    /**
     * @return array{0: User, 1: string}
     */
    private function placeCodOrder(?User $customer = null): array
    {
        $this->flushHeaders();
        $admin = User::factory()->staff(StaffRole::Manager)->create();
        $warehouse = Warehouse::query()->where('is_default', true)->first()
            ?? Warehouse::factory()->create(['is_default' => true, 'status' => 'active']);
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

        if ($customer) {
            $this->actingAs($customer);
        }

        $cart = $this->postJson('/api/v1/cart/items', [
            'product_variant_id' => $variant->id,
            'quantity' => 1,
        ])->assertOk();
        $session = $this->withHeader('X-Cart-Token', (string) $cart->headers->get('X-Cart-Token'))
            ->postJson('/api/v1/checkout/sessions', [
                'email' => 'com1@example.com',
                'shipping_method_code' => 'standard',
                'payment_method_code' => 'cod',
                'idempotency_key' => 'com1-'.uniqid(),
                'shipping_address' => [
                    'name' => 'COM1 Receiver',
                    'phone' => '01700000021',
                    'line1' => '21 Test Street',
                    'district' => 'Dhaka',
                    'division' => 'Dhaka',
                ],
            ])->assertCreated();

        $orderNumber = $this->postJson('/api/v1/checkout/sessions/'.$session->json('data.checkout_token').'/submit')
            ->assertCreated()
            ->json('data.order_number');

        return [$admin, $orderNumber];
    }

    private function fulfillUntilPacked(string $orderNumber): void
    {
        $this->postJson("/api/v1/staff/orders/{$orderNumber}/confirm")->assertOk();
        $itemId = $this->postJson("/api/v1/staff/orders/{$orderNumber}/allocate")->assertOk()->json('data.items.0.id');
        $pick = $this->postJson("/api/v1/staff/orders/{$orderNumber}/pick-tasks")->assertCreated();
        $this->postJson("/api/v1/staff/orders/pick-tasks/{$pick->json('data.id')}/complete", [
            'picks' => [['pick_task_line_id' => $pick->json('data.lines.0.id'), 'quantity_picked' => 1]],
        ])->assertOk();
        $this->postJson("/api/v1/staff/orders/{$orderNumber}/pack", [
            'pick_task_id' => $pick->json('data.id'),
            'carrier_code' => 'manual',
            'packages' => [[
                'package_code' => 'PKG-COM1-P',
                'items' => [['order_item_id' => $itemId, 'quantity' => 1]],
            ]],
        ])->assertCreated();
    }

    private function fulfillUntilDelivered(string $orderNumber): void
    {
        $this->fulfillUntilPacked($orderNumber);
        $shipmentId = Order::query()->where('order_number', $orderNumber)->firstOrFail()->shipments()->value('id');
        $this->postJson("/api/v1/staff/orders/shipments/{$shipmentId}/dispatch")->assertOk();
        $this->postJson("/api/v1/staff/orders/shipments/{$shipmentId}/deliver")->assertOk();
    }
}
