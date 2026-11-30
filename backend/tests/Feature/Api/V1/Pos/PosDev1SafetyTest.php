<?php

namespace Tests\Feature\Api\V1\Pos;

use App\Enums\StaffRole;
use App\Models\InventoryBalance;
use App\Models\Order;
use App\Models\PosSale;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\User;
use App\Models\Warehouse;
use App\Support\Money;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * POS-DEV-1 — concurrency, shared-warehouse consistency, receipt integrity, RBAC.
 * Reuses shared ReservationService / Order ledger (no separate POS stock books).
 */
class PosDev1SafetyTest extends TestCase
{
    use RefreshDatabase;

    private User $manager;

    private Warehouse $warehouse;

    private ProductVariant $variant;

    /** @var array<string, mixed> */
    private array $register;

    /** @var array<string, mixed> */
    private array $shift;

    protected function setUp(): void
    {
        parent::setUp();

        $this->manager = User::factory()->staff(StaffRole::Manager)->create();
        $this->actingAs($this->manager);

        $this->warehouse = Warehouse::factory()->create([
            'code' => 'WH-POSDEV1',
            'is_default' => true,
            'status' => 'active',
        ]);
        $product = Product::factory()->create([
            'status' => 'published',
            'published_at' => now()->subHour(),
        ]);
        $this->variant = ProductVariant::factory()->create([
            'product_id' => $product->id,
            'sku' => 'POSDEV-1',
            'barcode' => '8900000099001',
            'price_amount_minor' => Money::toMinor(1000),
            'status' => 'active',
            'is_default' => true,
        ]);
        InventoryBalance::factory()->create([
            'warehouse_id' => $this->warehouse->id,
            'product_variant_id' => $this->variant->id,
            'on_hand' => 1,
            'reserved' => 0,
        ]);

        $this->register = $this->postJson('/api/v1/staff/pos/registers', [
            'code' => 'POSDEV-REG',
            'name' => 'POSDEV Register',
            'warehouse_id' => $this->warehouse->id,
        ])->assertCreated()->json('data');

        $this->shift = $this->postJson("/api/v1/staff/pos/registers/{$this->register['id']}/shifts", [
            'opening_float_amount_minor' => 0,
        ])->assertCreated()->json('data');
    }

    private function openCart(): array
    {
        return $this->postJson("/api/v1/staff/pos/shifts/{$this->shift['id']}/carts")
            ->assertCreated()
            ->json('data');
    }

    public function test_last_unit_cannot_be_sold_twice_across_carts(): void
    {
        $cartA = $this->openCart();
        $cartB = $this->openCart();

        $this->postJson("/api/v1/staff/pos/carts/{$cartA['id']}/lines", [
            'code' => 'POSDEV-1',
            'quantity' => 1,
        ])->assertOk();
        $this->postJson("/api/v1/staff/pos/carts/{$cartB['id']}/lines", [
            'code' => 'POSDEV-1',
            'quantity' => 1,
        ])->assertOk();

        $saleA = $this->postJson("/api/v1/staff/pos/carts/{$cartA['id']}/checkout", [
            'payment_method' => 'cash',
            'amount_tendered_minor' => Money::toMinor(1000),
            'idempotency_key' => 'posdev-a',
            'expected_total_amount_minor' => Money::toMinor(1000),
        ])->assertCreated()->json('data');

        $this->postJson("/api/v1/staff/pos/carts/{$cartB['id']}/checkout", [
            'payment_method' => 'cash',
            'amount_tendered_minor' => Money::toMinor(1000),
            'idempotency_key' => 'posdev-b',
            'expected_total_amount_minor' => Money::toMinor(1000),
        ])->assertStatus(422)->assertJsonPath('code', 'insufficient_stock');

        $this->assertSame(1, Order::query()->count());
        $this->assertSame(1, PosSale::query()->count());
        $this->assertSame($saleA['id'], PosSale::query()->value('id'));

        $balance = InventoryBalance::query()
            ->where('product_variant_id', $this->variant->id)
            ->first();
        $this->assertSame(0, (int) $balance->on_hand);
        $this->assertSame(0, (int) $balance->reserved);
    }

    public function test_online_reservation_reduces_pos_sellable_stock(): void
    {
        // Simulate an online checkout reservation holding 1 unit at the shared warehouse.
        InventoryBalance::query()
            ->where('product_variant_id', $this->variant->id)
            ->update(['on_hand' => 2, 'reserved' => 1]);

        $cart = $this->openCart();
        $this->postJson("/api/v1/staff/pos/carts/{$cart['id']}/lines", [
            'code' => 'POSDEV-1',
            'quantity' => 2,
        ])->assertStatus(422)->assertJsonPath('code', 'insufficient_stock');

        $this->postJson("/api/v1/staff/pos/carts/{$cart['id']}/lines", [
            'code' => 'POSDEV-1',
            'quantity' => 1,
        ])->assertOk();

        $sale = $this->postJson("/api/v1/staff/pos/carts/{$cart['id']}/checkout", [
            'payment_method' => 'cash',
            'amount_tendered_minor' => Money::toMinor(1000),
            'idempotency_key' => 'posdev-online-aware',
        ])->assertCreated()->json('data');

        $order = Order::query()->findOrFail($sale['order_id']);
        $receipt = $this->getJson("/api/v1/staff/pos/sales/{$sale['id']}/receipt")
            ->assertOk()
            ->json('data.payload');

        $this->assertSame((int) $order->total_amount_minor, (int) $receipt['total_amount_minor']);
        $this->assertSame((int) $order->subtotal_amount_minor, (int) $receipt['subtotal_amount_minor']);
        $this->assertSame($order->order_number, $receipt['order_number']);
        $this->assertSame('Walk-in customer', $receipt['customer_label']);
        $this->assertArrayNotHasKey('email', $receipt);
        $this->assertArrayNotHasKey('phone', $receipt);
        $this->assertArrayNotHasKey('customer_email', $receipt);
    }

    public function test_customers_cannot_operate_pos_and_card_is_unavailable(): void
    {
        $customer = User::factory()->create();
        $this->actingAs($customer);
        $this->postJson("/api/v1/staff/pos/shifts/{$this->shift['id']}/carts")->assertForbidden();

        $this->actingAs($this->manager);
        $methods = collect($this->getJson('/api/v1/staff/pos/payment-methods')->assertOk()->json('data'))
            ->keyBy('code');
        $this->assertTrue($methods['cash']['available']);
        $this->assertFalse($methods['card']['available']);
    }

    public function test_duplicate_idempotency_does_not_double_deduct(): void
    {
        InventoryBalance::query()
            ->where('product_variant_id', $this->variant->id)
            ->update(['on_hand' => 5, 'reserved' => 0]);

        $cart = $this->openCart();
        $this->postJson("/api/v1/staff/pos/carts/{$cart['id']}/lines", [
            'code' => 'POSDEV-1',
            'quantity' => 2,
        ])->assertOk();

        $payload = [
            'payment_method' => 'cash',
            'amount_tendered_minor' => Money::toMinor(2000),
            'idempotency_key' => 'posdev-idem-1',
            'expected_total_amount_minor' => Money::toMinor(2000),
        ];
        $first = $this->postJson("/api/v1/staff/pos/carts/{$cart['id']}/checkout", $payload)
            ->assertCreated()
            ->json('data');
        $second = $this->postJson("/api/v1/staff/pos/carts/{$cart['id']}/checkout", $payload)
            ->assertCreated()
            ->json('data');

        $this->assertSame($first['id'], $second['id']);
        $this->assertSame(1, Order::query()->count());
        $this->assertSame(3, (int) InventoryBalance::query()
            ->where('product_variant_id', $this->variant->id)
            ->value('on_hand'));
    }
}
