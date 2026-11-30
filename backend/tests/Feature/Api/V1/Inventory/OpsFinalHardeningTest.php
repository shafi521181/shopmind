<?php

namespace Tests\Feature\Api\V1\Inventory;

use App\Enums\FulfillmentStatus;
use App\Enums\OrderStatus;
use App\Enums\StaffRole;
use App\Exceptions\DomainException;
use App\Models\AuditEvent;
use App\Models\InventoryAdjustment;
use App\Models\InventoryBalance;
use App\Models\InventoryMovement;
use App\Models\InventoryReservation;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\ProductReturn;
use App\Models\ProductVariant;
use App\Models\ReturnItem;
use App\Models\User;
use App\Models\Warehouse;
use App\Services\Inventory\ReservationService;
use App\Services\Inventory\TransferService;
use App\Services\Returns\RefundService;
use App\Services\Returns\ReturnService;
use App\Support\Money;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * OPS-FINAL — transfer shortfall, restock lock, refund lock, RBAC, reservation release.
 * Isolated RefreshDatabase fixtures only — no shared MySQL mutations.
 */
class OpsFinalHardeningTest extends TestCase
{
    use RefreshDatabase;

    private function manager(): User
    {
        $user = User::factory()->staff(StaffRole::Manager)->create();
        $this->actingAs($user);

        return $user;
    }

    public function test_transfer_under_receive_restores_shortfall_to_source_with_audit(): void
    {
        $manager = $this->manager();
        $from = Warehouse::factory()->create(['code' => 'OPS-FROM']);
        $to = Warehouse::factory()->create(['code' => 'OPS-TO']);
        $variant = ProductVariant::factory()->create();
        InventoryBalance::factory()->create([
            'warehouse_id' => $from->id,
            'product_variant_id' => $variant->id,
            'on_hand' => 10,
            'reserved' => 0,
        ]);

        $transfers = app(TransferService::class);
        $transfer = $transfers->create([
            'from_warehouse_id' => $from->id,
            'to_warehouse_id' => $to->id,
            'lines' => [['product_variant_id' => $variant->id, 'quantity_sent' => 5]],
        ], $manager);
        $transfers->ship($transfer, $manager);

        $this->assertSame(5, (int) InventoryBalance::query()->where('warehouse_id', $from->id)->value('on_hand'));

        $lineId = $transfer->fresh('lines')->lines->first()->id;
        $received = $transfers->receive($transfer->fresh('lines'), $manager, [$lineId => 3]);

        $this->assertSame('received', $received->status->value);
        $this->assertSame(3, (int) $received->lines->first()->quantity_received);
        // Destination got 3; shortfall 2 returned to source → source 5+2=7
        $this->assertSame(3, (int) InventoryBalance::query()->where('warehouse_id', $to->id)->value('on_hand'));
        $this->assertSame(7, (int) InventoryBalance::query()->where('warehouse_id', $from->id)->value('on_hand'));

        $this->assertTrue(
            InventoryMovement::query()
                ->where('reason_code', 'transfer_shortfall_return')
                ->where('quantity_delta', 2)
                ->exists()
        );
        $this->assertTrue(
            AuditEvent::query()->where('action', 'inventory.transfer.received')->exists()
        );

        // Idempotent receive: already received returns same state, no extra stock.
        $again = $transfers->receive($received->fresh('lines'), $manager, [$lineId => 3]);
        $this->assertSame(3, (int) InventoryBalance::query()->where('warehouse_id', $to->id)->value('on_hand'));
        $this->assertSame(7, (int) InventoryBalance::query()->where('warehouse_id', $from->id)->value('on_hand'));
        $this->assertSame($received->id, $again->id);
    }

    public function test_customer_cannot_create_warehouse_transfer(): void
    {
        $customer = User::factory()->create();
        $this->actingAs($customer);
        $from = Warehouse::factory()->create();
        $to = Warehouse::factory()->create();
        $variant = ProductVariant::factory()->create();

        $this->postJson('/api/v1/staff/inventory/transfers', [
            'from_warehouse_id' => $from->id,
            'to_warehouse_id' => $to->id,
            'lines' => [['product_variant_id' => $variant->id, 'quantity_sent' => 1]],
        ])->assertForbidden();
    }

    public function test_restock_decision_is_terminal_and_does_not_double_post(): void
    {
        $manager = $this->manager();
        $warehouse = Warehouse::factory()->create();
        $variant = ProductVariant::factory()->create();
        InventoryBalance::factory()->create([
            'warehouse_id' => $warehouse->id,
            'product_variant_id' => $variant->id,
            'on_hand' => 1,
            'reserved' => 0,
        ]);

        $order = Order::factory()->create([
            'status' => OrderStatus::Placed,
            'payment_status' => 'paid',
            'fulfillment_status' => FulfillmentStatus::Fulfilled,
            'warehouse_id' => $warehouse->id,
            'currency_code' => 'BDT',
            'total_amount_minor' => Money::toMinor(1000),
        ]);
        $item = OrderItem::query()->create([
            'order_id' => $order->id,
            'product_variant_id' => $variant->id,
            'sku' => $variant->sku,
            'name_snapshot' => 'OPS return item',
            'quantity' => 1,
            'unit_price_amount_minor' => Money::toMinor(1000),
            'line_total_amount_minor' => Money::toMinor(1000),
            'currency_code' => 'BDT',
        ]);

        $return = ProductReturn::query()->create([
            'return_number' => 'RET-OPS-1',
            'order_id' => $order->id,
            'status' => 'inspected',
            'reason_code' => 'damaged',
            'requested_at' => now(),
        ]);
        ReturnItem::query()->create([
            'return_id' => $return->id,
            'order_item_id' => $item->id,
            'quantity' => 1,
        ]);

        $service = app(ReturnService::class);
        $service->decideRestock($return->fresh(), 'restock', $manager);
        $this->assertSame(1, InventoryAdjustment::query()->where('reason_code', 'return_restock')->count());
        $this->assertSame(2, (int) InventoryBalance::query()->where('warehouse_id', $warehouse->id)->value('on_hand'));

        // Same decision replay — no second adjustment / stock bump.
        $service->decideRestock($return->fresh(), 'restock', $manager);
        $this->assertSame(1, InventoryAdjustment::query()->where('reason_code', 'return_restock')->count());
        $this->assertSame(2, (int) InventoryBalance::query()->where('warehouse_id', $warehouse->id)->value('on_hand'));

        try {
            $service->decideRestock($return->fresh(), 'dispose', $manager);
            $this->fail('Expected restock_decision_locked');
        } catch (DomainException $e) {
            $this->assertSame('restock_decision_locked', $e->errorCode());
        }
    }

    public function test_reservation_release_is_idempotent_no_double_restore(): void
    {
        $warehouse = Warehouse::factory()->create();
        $variant = ProductVariant::factory()->create();
        InventoryBalance::factory()->create([
            'warehouse_id' => $warehouse->id,
            'product_variant_id' => $variant->id,
            'on_hand' => 3,
            'reserved' => 0,
        ]);

        $reservations = app(ReservationService::class);
        $reservation = $reservations->reserve([
            'warehouse_id' => $warehouse->id,
            'product_variant_id' => $variant->id,
            'quantity' => 2,
            'owner_type' => 'checkout',
            'owner_id' => 9001,
            'idempotency_key' => 'ops-final-rsv-1',
        ]);

        $balance = InventoryBalance::query()->where('warehouse_id', $warehouse->id)->first();
        $this->assertSame(2, $balance->reserved);
        $this->assertSame(1, $balance->available());

        $reservations->release($reservation);
        $reservations->release($reservation->fresh());

        $balance->refresh();
        $this->assertSame(0, $balance->reserved);
        $this->assertSame(3, $balance->available());
        $this->assertSame(1, InventoryReservation::query()->where('status', 'released')->count());
    }

    public function test_refund_execute_respects_order_total_in_bdt_after_lock(): void
    {
        $manager = $this->manager();
        $order = Order::factory()->create([
            'status' => OrderStatus::Placed,
            'payment_status' => 'paid',
            'payment_method_code' => 'cod',
            'currency_code' => 'BDT',
            'total_amount_minor' => Money::toMinor(500),
        ]);

        $refunds = app(RefundService::class);
        $first = $refunds->execute($order, Money::toMinor(500), null, $manager, 'ops-rf-1');
        $this->assertSame('posted', $first->status);
        $this->assertSame('BDT', $first->currency_code);

        try {
            $refunds->execute($order->fresh(), Money::toMinor(1), null, $manager, 'ops-rf-2');
            $this->fail('Expected refund_exceeds_total');
        } catch (DomainException $e) {
            $this->assertSame('refund_exceeds_total', $e->errorCode());
        }

        // Idempotent replay of first key
        $again = $refunds->execute($order->fresh(), Money::toMinor(500), null, $manager, 'ops-rf-1');
        $this->assertSame($first->id, $again->id);
    }
}
