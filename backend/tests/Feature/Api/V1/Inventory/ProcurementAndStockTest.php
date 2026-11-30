<?php

namespace Tests\Feature\Api\V1\Inventory;

use App\Enums\StaffRole;
use App\Models\InventoryBalance;
use App\Models\InventoryMovement;
use App\Models\ProductVariant;
use App\Models\Supplier;
use App\Models\User;
use App\Models\Warehouse;
use App\Services\Inventory\GoodsReceiptService;
use App\Services\Inventory\PurchaseOrderService;
use App\Services\Inventory\ReservationService;
use App\Services\Inventory\TransferService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProcurementAndStockTest extends TestCase
{
    use RefreshDatabase;

    private function manager(): User
    {
        $user = User::factory()->staff(StaffRole::Manager)->create();
        $this->actingAs($user);

        return $user;
    }

    public function test_po_submit_increases_incoming_not_available_to_sell(): void
    {
        $manager = $this->manager();
        $warehouse = Warehouse::factory()->create();
        $variant = ProductVariant::factory()->create();
        InventoryBalance::factory()->create([
            'warehouse_id' => $warehouse->id,
            'product_variant_id' => $variant->id,
            'on_hand' => 0,
            'incoming' => 0,
        ]);

        $supplier = Supplier::query()->create([
            'code' => 'SUP-DEMO',
            'name' => 'Demo Supplier Co',
            'status' => 'active',
            'currency_code' => 'BDT',
        ]);

        /** @var PurchaseOrderService $pos */
        $pos = app(PurchaseOrderService::class);
        $po = $pos->create([
            'supplier_id' => $supplier->id,
            'warehouse_id' => $warehouse->id,
            'lines' => [[
                'product_variant_id' => $variant->id,
                'quantity_ordered' => 20,
                'unit_cost_amount_minor' => 10000,
            ]],
        ], $manager);

        $pos->submit($po, $manager);

        $balance = InventoryBalance::query()->first();
        $this->assertSame(20, $balance->incoming);
        $this->assertSame(0, $balance->on_hand);
        $this->assertSame(0, $balance->available());

        // Cannot reserve against incoming-only stock
        $this->expectException(\App\Exceptions\DomainException::class);
        app(ReservationService::class)->reserve([
            'warehouse_id' => $warehouse->id,
            'product_variant_id' => $variant->id,
            'quantity' => 1,
            'owner_type' => 'cart',
            'owner_id' => 1,
        ]);
    }

    public function test_goods_receipt_converts_incoming_to_sellable_on_hand(): void
    {
        $manager = $this->manager();
        $warehouse = Warehouse::factory()->create();
        $variant = ProductVariant::factory()->create();
        InventoryBalance::factory()->create([
            'warehouse_id' => $warehouse->id,
            'product_variant_id' => $variant->id,
            'on_hand' => 0,
            'incoming' => 0,
        ]);
        $supplier = Supplier::query()->create([
            'code' => 'SUP-2',
            'name' => 'Fixture Vendor',
            'status' => 'active',
            'currency_code' => 'BDT',
        ]);

        $pos = app(PurchaseOrderService::class);
        $po = $pos->create([
            'supplier_id' => $supplier->id,
            'warehouse_id' => $warehouse->id,
            'lines' => [[
                'product_variant_id' => $variant->id,
                'quantity_ordered' => 10,
                'unit_cost_amount_minor' => 5000,
            ]],
        ], $manager);
        $pos->submit($po->fresh('lines'), $manager);

        $grn = app(GoodsReceiptService::class)->receive([
            'purchase_order_id' => $po->id,
            'idempotency_key' => 'grn-1',
            'lines' => [[
                'purchase_order_line_id' => $po->lines()->first()->id,
                'quantity_received' => 10,
            ]],
        ], $manager);

        // Idempotent replay
        $grn2 = app(GoodsReceiptService::class)->receive([
            'purchase_order_id' => $po->id,
            'idempotency_key' => 'grn-1',
            'lines' => [[
                'purchase_order_line_id' => $po->lines()->first()->id,
                'quantity_received' => 10,
            ]],
        ], $manager);

        $this->assertSame($grn->id, $grn2->id);

        $balance = InventoryBalance::query()->first();
        $this->assertSame(10, $balance->on_hand);
        $this->assertSame(0, $balance->incoming);
        $this->assertSame(10, $balance->available());
        $this->assertTrue(InventoryMovement::query()->where('type', 'receive')->exists());
    }

    public function test_transfer_ship_and_receive_moves_stock_between_warehouses(): void
    {
        $manager = $this->manager();
        $from = Warehouse::factory()->create(['code' => 'WH-A']);
        $to = Warehouse::factory()->create(['code' => 'WH-B']);
        $variant = ProductVariant::factory()->create();
        InventoryBalance::factory()->create([
            'warehouse_id' => $from->id,
            'product_variant_id' => $variant->id,
            'on_hand' => 8,
        ]);

        $transfers = app(TransferService::class);
        $transfer = $transfers->create([
            'from_warehouse_id' => $from->id,
            'to_warehouse_id' => $to->id,
            'lines' => [['product_variant_id' => $variant->id, 'quantity_sent' => 3]],
        ], $manager);

        $transfers->ship($transfer, $manager);
        $this->assertSame(5, InventoryBalance::query()->where('warehouse_id', $from->id)->value('on_hand'));

        $transfers->receive($transfer->fresh('lines'), $manager);
        $this->assertSame(3, InventoryBalance::query()->where('warehouse_id', $to->id)->value('on_hand'));
    }

    public function test_api_warehouse_and_adjustment_flow(): void
    {
        $this->manager();

        $wh = $this->postJson('/api/v1/staff/inventory/warehouses', [
            'code' => 'DHK-01',
            'name' => 'Dhaka Main',
            'is_default' => true,
        ])->assertCreated()->json('data');

        $this->postJson("/api/v1/staff/inventory/warehouses/{$wh['id']}/bins", [
            'code' => 'A-01',
            'name' => 'Aisle A',
        ])->assertCreated();

        $variant = ProductVariant::factory()->create();
        InventoryBalance::factory()->create([
            'warehouse_id' => $wh['id'],
            'product_variant_id' => $variant->id,
            'on_hand' => 10,
            'reorder_point' => 5,
        ]);

        $this->postJson('/api/v1/staff/inventory/adjustments', [
            'warehouse_id' => $wh['id'],
            'product_variant_id' => $variant->id,
            'quantity_delta' => -2,
            'reason_code' => 'shrinkage',
            'idempotency_key' => 'adj-1',
        ])->assertCreated();

        $balance = InventoryBalance::query()->where('warehouse_id', $wh['id'])->first();
        $this->assertSame(8, $balance->on_hand);

        $this->postJson('/api/v1/staff/inventory/adjustments/reclassify', [
            'warehouse_id' => $wh['id'],
            'product_variant_id' => $variant->id,
            'quantity' => 1,
            'from' => 'on_hand',
            'to' => 'damaged',
            'reason_code' => 'qc_fail',
        ])->assertCreated();

        $balance->refresh();
        $this->assertSame(1, $balance->damaged);
        $this->assertSame(7, $balance->available()); // 8 on_hand - 0 reserved - 1 damaged
    }

    public function test_reservation_release_and_convert_via_api(): void
    {
        $this->manager();
        $warehouse = Warehouse::factory()->create();
        $variant = ProductVariant::factory()->create();
        InventoryBalance::factory()->create([
            'warehouse_id' => $warehouse->id,
            'product_variant_id' => $variant->id,
            'on_hand' => 5,
        ]);

        $res = $this->postJson('/api/v1/staff/inventory/reservations', [
            'warehouse_id' => $warehouse->id,
            'product_variant_id' => $variant->id,
            'quantity' => 2,
            'owner_type' => 'checkout',
            'owner_id' => 9,
            'idempotency_key' => 'chk-9',
        ])->assertCreated()->json('data');

        $this->assertSame(2, InventoryBalance::query()->first()->reserved);

        $this->postJson('/api/v1/staff/inventory/reservations/'.$res['id'].'/convert', [
            'idempotency_key' => 'fulfill-9',
        ])->assertOk()->assertJsonPath('data.status', 'consumed');

        $balance = InventoryBalance::query()->first();
        $this->assertSame(3, $balance->on_hand);
        $this->assertSame(0, $balance->reserved);
    }

    public function test_replenishment_suggestions_exclude_covered_incoming(): void
    {
        $this->manager();
        $warehouse = Warehouse::factory()->create();
        $variant = ProductVariant::factory()->create();
        InventoryBalance::factory()->create([
            'warehouse_id' => $warehouse->id,
            'product_variant_id' => $variant->id,
            'on_hand' => 1,
            'incoming' => 20,
            'reorder_point' => 5,
            'reorder_quantity' => 10,
        ]);

        $suggestions = $this->getJson('/api/v1/staff/inventory/replenishment-suggestions')
            ->assertOk()
            ->json('data');

        // incoming already covers reorder suggestion → empty
        $this->assertSame([], $suggestions);
    }
}
