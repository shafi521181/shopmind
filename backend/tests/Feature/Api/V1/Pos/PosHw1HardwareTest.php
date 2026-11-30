<?php

namespace Tests\Feature\Api\V1\Pos;

use App\Enums\StaffRole;
use App\Enums\VariantStatus;
use App\Models\InventoryBalance;
use App\Models\Order;
use App\Models\PosSale;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\User;
use App\Models\Warehouse;
use App\Services\Pos\PosHardwareReadinessService;
use App\Services\Pos\PosReceiptTextLayout;
use App\Support\Money;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * POS-HW-1 — simulated barcode / receipt / hardware readiness.
 * No physical devices; PHYSICAL_VERIFIED never claimed.
 */
class PosHw1HardwareTest extends TestCase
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
        config([
            'shopmind.pos.hardware.physical_verified' => false,
            'shopmind.pos.hardware.receipt_paper_width_mm' => 80,
            'shopmind.pos.hardware.escpos_adapter_implemented' => false,
            'shopmind.pos.hardware.cash_drawer_adapter_implemented' => false,
        ]);

        $this->manager = User::factory()->staff(StaffRole::Manager)->create();
        $this->actingAs($this->manager);

        $this->warehouse = Warehouse::factory()->create([
            'code' => 'WH-POSHW1',
            'is_default' => true,
            'status' => 'active',
        ]);
        $product = Product::factory()->create([
            'status' => 'published',
            'published_at' => now()->subHour(),
        ]);
        $this->variant = ProductVariant::factory()->create([
            'product_id' => $product->id,
            'sku' => 'POSHW-SKU-1',
            'barcode' => '8900000011111',
            'price_amount_minor' => Money::toMinor(500),
            'status' => 'active',
            'is_default' => true,
        ]);
        InventoryBalance::factory()->create([
            'warehouse_id' => $this->warehouse->id,
            'product_variant_id' => $this->variant->id,
            'on_hand' => 5,
            'reserved' => 0,
        ]);

        $this->register = $this->postJson('/api/v1/staff/pos/registers', [
            'code' => 'POSHW-REG',
            'name' => 'POSHW Register',
            'warehouse_id' => $this->warehouse->id,
        ])->assertCreated()->json('data');

        $this->shift = $this->postJson("/api/v1/staff/pos/registers/{$this->register['id']}/shifts", [
            'opening_float_amount_minor' => 0,
        ])->assertCreated()->json('data');
    }

    public function test_hardware_readiness_never_claims_physical_or_escpos(): void
    {
        $data = $this->getJson('/api/v1/staff/pos/hardware/readiness')
            ->assertOk()
            ->json('data');

        $this->assertFalse($data['physical_verified_claim']);
        $this->assertSame('UNKNOWN', $data['device_models']);
        $by = collect($data['capabilities'])->keyBy('code');
        $this->assertSame(PosHardwareReadinessService::SOFTWARE_VERIFIED, $by['keyboard_wedge_scanner']['status']);
        $this->assertSame(PosHardwareReadinessService::SOFTWARE_VERIFIED, $by['barcode_mapping']['status']);
        $this->assertSame(PosHardwareReadinessService::SOFTWARE_VERIFIED, $by['receipt_browser_print']['status']);
        $this->assertSame(PosHardwareReadinessService::SIMULATED_VERIFIED, $by['receipt_text_layout']['status']);
        $this->assertSame(PosHardwareReadinessService::BLOCKED, $by['escpos_direct']['status']);
        $this->assertSame(PosHardwareReadinessService::BLOCKED, $by['cash_drawer']['status']);
        $this->assertFalse($by['escpos_direct']['physical_verified']);
        $this->assertFalse($data['sample_receipt_layout']['channel'] === 'escpos_usb');
    }

    public function test_barcode_lookup_unknown_ambiguous_inactive_and_oos(): void
    {
        $shiftId = $this->shift['id'];

        $this->getJson("/api/v1/staff/pos/shifts/{$shiftId}/lookup?code=DOES-NOT-EXIST")
            ->assertNotFound()
            ->assertJsonPath('code', 'sku_not_found');

        // Ambiguous: other variant SKU equals this barcode (unique barcode column preserved).
        $otherProduct = Product::factory()->create([
            'status' => 'published',
            'published_at' => now()->subHour(),
        ]);
        $dup = ProductVariant::factory()->create([
            'product_id' => $otherProduct->id,
            'sku' => '8900000011111',
            'barcode' => '8900000022222',
            'price_amount_minor' => Money::toMinor(100),
            'status' => 'active',
            'is_default' => true,
        ]);

        $this->getJson("/api/v1/staff/pos/shifts/{$shiftId}/lookup?code=8900000011111")
            ->assertStatus(409)
            ->assertJsonPath('code', 'ambiguous_barcode');

        $inactive = ProductVariant::factory()->create([
            'product_id' => $this->variant->product_id,
            'sku' => 'POSHW-INACTIVE',
            'barcode' => '8900000099999',
            'price_amount_minor' => Money::toMinor(100),
            'status' => VariantStatus::Inactive,
            'is_default' => false,
        ]);
        $this->getJson("/api/v1/staff/pos/shifts/{$shiftId}/lookup?code={$inactive->barcode}")
            ->assertStatus(422)
            ->assertJsonPath('code', 'variant_unavailable');

        // Clear ambiguity for OOS path (rename conflicting SKU).
        $dup->forceFill(['sku' => 'POSHW-SKU-DUP'])->save();
        InventoryBalance::query()
            ->where('product_variant_id', $this->variant->id)
            ->update(['on_hand' => 0, 'reserved' => 0]);

        $oos = $this->getJson("/api/v1/staff/pos/shifts/{$shiftId}/lookup?code=POSHW-SKU-1")
            ->assertOk()
            ->json('data');
        $this->assertTrue($oos['out_of_stock']);
        $this->assertSame(0, $oos['available']);

        $cart = $this->postJson("/api/v1/staff/pos/shifts/{$shiftId}/carts")->assertCreated()->json('data');
        $this->postJson("/api/v1/staff/pos/carts/{$cart['id']}/lines", [
            'code' => 'POSHW-SKU-1',
            'quantity' => 1,
        ])->assertStatus(422);
    }

    public function test_duplicate_scan_increments_qty_and_idempotent_checkout(): void
    {
        InventoryBalance::query()
            ->where('product_variant_id', $this->variant->id)
            ->update(['on_hand' => 5, 'reserved' => 0]);

        $shiftId = $this->shift['id'];
        $cart = $this->postJson("/api/v1/staff/pos/shifts/{$shiftId}/carts")->assertCreated()->json('data');

        $this->postJson("/api/v1/staff/pos/carts/{$cart['id']}/lines", [
            'code' => '8900000011111',
            'quantity' => 1,
        ])->assertOk();
        $again = $this->postJson("/api/v1/staff/pos/carts/{$cart['id']}/lines", [
            'code' => '8900000011111',
            'quantity' => 1,
        ])->assertOk()->json('data');

        $this->assertSame(2, (int) $again['lines'][0]['quantity']);

        $key = 'pos-hw-idem-'.uniqid();
        $sale1 = $this->postJson("/api/v1/staff/pos/carts/{$cart['id']}/checkout", [
            'payment_method' => 'cash',
            'amount_tendered_minor' => Money::toMinor(1000),
            'idempotency_key' => $key,
        ])->assertSuccessful()->json('data');

        $sale2 = $this->postJson("/api/v1/staff/pos/carts/{$cart['id']}/checkout", [
            'payment_method' => 'cash',
            'amount_tendered_minor' => Money::toMinor(1000),
            'idempotency_key' => $key,
        ])->assertSuccessful()->json('data');

        $this->assertSame($sale1['id'], $sale2['id']);
        $this->assertSame(1, PosSale::query()->count());
        $this->assertSame(1, Order::query()->count());

        $receipt = $this->getJson("/api/v1/staff/pos/sales/{$sale1['id']}/receipt")
            ->assertOk()
            ->json('data.payload');
        $this->assertSame(80, $receipt['paper_width_mm']);
        $this->assertSame('browser_print', $receipt['print_channel']);
        $this->assertFalse($receipt['escpos_adapter']);
        $this->assertStringContainsString('RCPT-', $receipt['printer_layout']['text']);
        $encoded = (string) json_encode($receipt);
        $this->assertStringNotContainsString('@', $encoded);
        $this->assertArrayNotHasKey('customer_email', $receipt);
        $this->assertArrayNotHasKey('customer_phone', $receipt);
    }

    public function test_receipt_text_layout_supports_58_and_80mm(): void
    {
        $layout = app(PosReceiptTextLayout::class);
        $payload = [
            'receipt_number' => 'RCPT-W',
            'store' => ['name' => 'ShopMind'],
            'lines' => [['name' => 'Item', 'qty' => 1, 'line_total_amount_minor' => 100]],
            'total_amount_minor' => 100,
            'payment_method' => 'cash',
            'currency_code' => 'BDT',
        ];
        $narrow = $layout->render($payload, 58);
        $wide = $layout->render($payload, 80);
        $this->assertSame(58, $narrow['paper_width_mm']);
        $this->assertSame(32, $narrow['chars_per_line']);
        $this->assertSame(80, $wide['paper_width_mm']);
        $this->assertSame(42, $wide['chars_per_line']);
        $this->assertSame('browser_print', $narrow['channel']);
    }

    public function test_cash_drawer_simulate_does_not_claim_physical_open(): void
    {
        $data = $this->postJson('/api/v1/staff/pos/hardware/cash-drawer/simulate')
            ->assertOk()
            ->json('data');
        $this->assertTrue($data['accepted']);
        $this->assertSame('simulated', $data['mode']);
        $this->assertFalse($data['drawer_opened']);
        $this->assertFalse($data['physical_verified']);
    }

    public function test_customer_cannot_access_pos_hardware_readiness(): void
    {
        $customer = User::factory()->create();
        $this->actingAs($customer)
            ->getJson('/api/v1/staff/pos/hardware/readiness')
            ->assertForbidden();
    }
}
