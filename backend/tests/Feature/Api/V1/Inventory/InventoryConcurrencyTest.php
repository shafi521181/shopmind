<?php

namespace Tests\Feature\Api\V1\Inventory;

use App\Enums\StaffRole;
use App\Exceptions\DomainException;
use App\Models\InventoryBalance;
use App\Models\ProductVariant;
use App\Models\User;
use App\Models\Warehouse;
use App\Services\Inventory\ReservationService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class InventoryConcurrencyTest extends TestCase
{
    use RefreshDatabase;

    public function test_second_reservation_fails_when_stock_exhausted_under_row_locks(): void
    {
        $warehouse = Warehouse::factory()->create();
        $variant = ProductVariant::factory()->create();
        InventoryBalance::factory()->create([
            'warehouse_id' => $warehouse->id,
            'product_variant_id' => $variant->id,
            'on_hand' => 5,
            'reserved' => 0,
        ]);

        /** @var ReservationService $service */
        $service = app(ReservationService::class);

        $first = $service->reserve([
            'warehouse_id' => $warehouse->id,
            'product_variant_id' => $variant->id,
            'quantity' => 5,
            'owner_type' => 'checkout',
            'owner_id' => 101,
            'idempotency_key' => 'checkout-101-a',
        ]);

        $this->assertSame('active', $first->status->value);

        try {
            $service->reserve([
                'warehouse_id' => $warehouse->id,
                'product_variant_id' => $variant->id,
                'quantity' => 1,
                'owner_type' => 'checkout',
                'owner_id' => 102,
                'idempotency_key' => 'checkout-102-a',
            ]);
            $this->fail('Expected insufficient_stock DomainException');
        } catch (DomainException $e) {
            $this->assertSame('insufficient_stock', $e->errorCode());
        }

        $balance = InventoryBalance::query()
            ->where('warehouse_id', $warehouse->id)
            ->where('product_variant_id', $variant->id)
            ->first();

        $this->assertSame(5, $balance->on_hand);
        $this->assertSame(5, $balance->reserved);
        $this->assertSame(0, $balance->available());
    }

    public function test_simultaneous_checkout_style_reservations_do_not_oversell(): void
    {
        $warehouse = Warehouse::factory()->create();
        $variant = ProductVariant::factory()->create();
        InventoryBalance::factory()->create([
            'warehouse_id' => $warehouse->id,
            'product_variant_id' => $variant->id,
            'on_hand' => 1,
            'reserved' => 0,
        ]);

        /** @var ReservationService $service */
        $service = app(ReservationService::class);

        $outcomes = ['ok' => 0, 'fail' => 0];

        // Simulate two checkout attempts contending for the last unit.
        // SQLite serializes lockForUpdate; MySQL would block — both must yield exactly one success.
        foreach ([201, 202] as $ownerId) {
            try {
                DB::transaction(function () use ($service, $warehouse, $variant, $ownerId, &$outcomes) {
                    $service->reserve([
                        'warehouse_id' => $warehouse->id,
                        'product_variant_id' => $variant->id,
                        'quantity' => 1,
                        'owner_type' => 'checkout',
                        'owner_id' => $ownerId,
                        'idempotency_key' => 'sim-checkout-'.$ownerId,
                    ]);
                    $outcomes['ok']++;
                });
            } catch (DomainException $e) {
                $this->assertSame('insufficient_stock', $e->errorCode());
                $outcomes['fail']++;
            }
        }

        $this->assertSame(1, $outcomes['ok']);
        $this->assertSame(1, $outcomes['fail']);

        $balance = InventoryBalance::query()
            ->where('warehouse_id', $warehouse->id)
            ->where('product_variant_id', $variant->id)
            ->first();

        $this->assertSame(1, $balance->reserved);
        $this->assertSame(0, $balance->available());
    }

    public function test_reservation_idempotency_does_not_double_reserve(): void
    {
        $warehouse = Warehouse::factory()->create();
        $variant = ProductVariant::factory()->create();
        InventoryBalance::factory()->create([
            'warehouse_id' => $warehouse->id,
            'product_variant_id' => $variant->id,
            'on_hand' => 10,
        ]);

        $service = app(ReservationService::class);
        $payload = [
            'warehouse_id' => $warehouse->id,
            'product_variant_id' => $variant->id,
            'quantity' => 3,
            'owner_type' => 'cart',
            'owner_id' => 55,
            'idempotency_key' => 'cart-55-line-1',
        ];

        $a = $service->reserve($payload);
        $b = $service->reserve($payload);

        $this->assertSame($a->id, $b->id);
        $this->assertSame(3, InventoryBalance::query()->first()->reserved);
    }

    public function test_failed_reservation_does_not_partially_mutate_stock(): void
    {
        $warehouse = Warehouse::factory()->create();
        $variant = ProductVariant::factory()->create();
        InventoryBalance::factory()->create([
            'warehouse_id' => $warehouse->id,
            'product_variant_id' => $variant->id,
            'on_hand' => 2,
            'reserved' => 0,
            'damaged' => 0,
        ]);

        $service = app(ReservationService::class);

        try {
            $service->reserve([
                'warehouse_id' => $warehouse->id,
                'product_variant_id' => $variant->id,
                'quantity' => 5,
                'owner_type' => 'order',
                'owner_id' => 1,
            ]);
            $this->fail('Expected failure');
        } catch (DomainException) {
            // expected
        }

        $balance = InventoryBalance::query()->first();
        $this->assertSame(2, $balance->on_hand);
        $this->assertSame(0, $balance->reserved);
        $this->assertDatabaseCount('inventory_reservations', 0);
    }

    public function test_staff_without_inventory_permission_is_forbidden(): void
    {
        $support = User::factory()->staff(StaffRole::Support)->create();
        $this->actingAs($support);

        $this->postJson('/api/v1/staff/inventory/reservations', [
            'warehouse_id' => 1,
            'product_variant_id' => 1,
            'quantity' => 1,
            'owner_type' => 'cart',
            'owner_id' => 1,
        ])->assertForbidden();
    }
}
