<?php

namespace Tests\Feature\Api\V1\B2bPos;

use App\Enums\StaffRole;
use App\Models\Company;
use App\Models\InventoryBalance;
use App\Models\Order;
use App\Models\PosOfflineSyncLog;
use App\Models\PosSale;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\Quotation;
use App\Models\User;
use App\Models\Warehouse;
use App\Support\Money;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class B2bPosPhase21Test extends TestCase
{
    use RefreshDatabase;

    /**
     * @return array{warehouse: Warehouse, variant: ProductVariant, manager: User}
     */
    private function seedCatalog(int $onHand = 50): array
    {
        $manager = User::factory()->staff(StaffRole::Manager)->create();
        $warehouse = Warehouse::factory()->create([
            'code' => 'WH-POS',
            'is_default' => true,
            'status' => 'active',
        ]);
        $product = Product::factory()->create(['status' => 'published', 'published_at' => now()->subHour()]);
        $variant = ProductVariant::factory()->create([
            'product_id' => $product->id,
            'sku' => 'SKU-B2B-1',
            'barcode' => '8901001001001',
            'price_amount_minor' => Money::toMinor(1000),
            'status' => 'active',
            'is_default' => true,
        ]);
        InventoryBalance::factory()->create([
            'warehouse_id' => $warehouse->id,
            'product_variant_id' => $variant->id,
            'on_hand' => $onHand,
            'reserved' => 0,
        ]);

        return compact('warehouse', 'variant', 'manager');
    }

    public function test_b2b_rfq_quote_approval_idempotent_conversion_and_credit_limit(): void
    {
        ['variant' => $variant, 'manager' => $manager, 'warehouse' => $warehouse] = $this->seedCatalog();
        $this->actingAs($manager);

        $list = $this->postJson('/api/v1/staff/b2b/price-lists', [
            'code' => 'CORP-A',
            'name' => 'Corporate A',
        ])->assertCreated()->json('data');

        $this->postJson("/api/v1/staff/b2b/price-lists/{$list['id']}/items", [
            'product_variant_id' => $variant->id,
            'unit_price_amount_minor' => Money::toMinor(800),
            'min_quantity' => 1,
        ])->assertCreated();

        $company = $this->postJson('/api/v1/staff/b2b/companies', [
            'name' => 'Acme BD Ltd',
            'billing_email' => 'ap@acme.test',
            'credit_limit_amount_minor' => Money::toMinor(100000),
            'default_price_list_id' => $list['id'],
        ])->assertCreated()->json('data');

        $this->postJson("/api/v1/staff/b2b/companies/{$company['id']}/contacts", [
            'name' => 'Buyer One',
            'email' => 'buyer@acme.test',
            'is_primary' => true,
        ])->assertCreated();

        $this->postJson("/api/v1/staff/b2b/companies/{$company['id']}/contracts", [
            'corporate_price_list_id' => $list['id'],
            'status' => 'active',
            'pricing_rules' => ['catalog_percent_off' => 5],
        ])->assertCreated();

        $resolved = $this->getJson("/api/v1/staff/b2b/companies/{$company['id']}/pricing/resolve?product_variant_id={$variant->id}&quantity=2")
            ->assertOk()
            ->json('data');
        $this->assertSame(Money::toMinor(800), $resolved['unit_price_amount_minor']);
        $this->assertSame('contract', $resolved['pricing_source']);

        $rfq = $this->postJson('/api/v1/staff/b2b/rfqs', [
            'company_id' => $company['id'],
            'buyer_po_reference' => 'PO-BUYER-991',
            'lines' => [
                [
                    'product_variant_id' => $variant->id,
                    'quantity' => 5,
                    'description' => 'Office units',
                ],
            ],
        ])->assertCreated()
            ->assertJsonPath('data.buyer_po_reference', 'PO-BUYER-991')
            ->json('data');

        $this->postJson("/api/v1/staff/b2b/rfqs/{$rfq['id']}/assign", [
            'assigned_to' => $manager->id,
        ])->assertOk()->assertJsonPath('data.status', 'reviewing');

        $quote = $this->postJson("/api/v1/staff/b2b/rfqs/{$rfq['id']}/quotations", [])
            ->assertCreated()
            ->assertJsonPath('data.workflow_status', 'draft')
            ->assertJsonPath('data.revision', 1)
            ->json('data');

        $this->assertSame(Money::toMinor(4000), $quote['total_amount_minor']);

        $rev = $this->postJson("/api/v1/staff/b2b/quotations/{$quote['id']}/revise", [
            'lines' => [
                [
                    'product_variant_id' => $variant->id,
                    'quantity' => 3,
                ],
            ],
        ])->assertCreated()
            ->assertJsonPath('data.revision', 2)
            ->json('data');

        $this->postJson("/api/v1/staff/b2b/quotations/{$rev['id']}/submit")->assertOk()
            ->assertJsonPath('data.workflow_status', 'pending_approval');

        $this->postJson("/api/v1/staff/b2b/quotations/{$rev['id']}/approve")->assertOk()
            ->assertJsonPath('data.workflow_status', 'approved');

        $this->postJson("/api/v1/staff/b2b/quotations/{$rev['id']}/send")->assertOk()
            ->assertJsonPath('data.workflow_status', 'sent');

        $this->postJson("/api/v1/staff/b2b/quotations/{$rev['id']}/accept")->assertOk()
            ->assertJsonPath('data.workflow_status', 'accepted');

        $order1 = $this->postJson("/api/v1/staff/b2b/quotations/{$rev['id']}/convert", [
            'idempotency_key' => 'b2b-convert-1',
            'warehouse_id' => $warehouse->id,
        ])->assertCreated()->json('data');

        $order2 = $this->postJson("/api/v1/staff/b2b/quotations/{$rev['id']}/convert", [
            'idempotency_key' => 'b2b-convert-1',
            'warehouse_id' => $warehouse->id,
        ])->assertCreated()->json('data');

        $this->assertSame($order1['id'], $order2['id']);
        $this->assertSame('b2b', $order1['channel']);
        $this->assertSame($company['id'], $order1['company_id']);
        $this->assertStringContainsString('PO-BUYER-991', (string) $order1['customer_note']);

        $companyFresh = Company::query()->find($company['id']);
        $this->assertSame(Money::toMinor(2400), (int) $companyFresh->credit_used_amount_minor);

        // Credit limit enforcement via Finance
        $this->postJson("/api/v1/staff/finance/companies/{$company['id']}/credit-limit", [
            'credit_limit_amount_minor' => Money::toMinor(1000),
        ])->assertStatus(422)->assertJsonPath('code', 'credit_limit_below_used');

        $this->assertSame(1, Order::query()->where('channel', 'b2b')->count());
        $this->assertNotNull(Quotation::query()->find($rev['id'])->converted_order_id);
        $this->assertDatabaseHas('invoices', ['quotation_id' => $rev['id']]);
        $invoiceId = \App\Models\Invoice::query()->where('quotation_id', $rev['id'])->value('id');
        $this->assertDatabaseHas('receivables', ['invoice_id' => $invoiceId, 'status' => 'open']);
    }

    public function test_pos_sale_inventory_receipt_return_close_and_offline_reject(): void
    {
        ['variant' => $variant, 'manager' => $manager, 'warehouse' => $warehouse] = $this->seedCatalog(10);
        $this->actingAs($manager);

        $register = $this->postJson('/api/v1/staff/pos/registers', [
            'code' => 'REG-1',
            'name' => 'Front Counter',
            'warehouse_id' => $warehouse->id,
        ])->assertCreated()->json('data');

        $shift = $this->postJson("/api/v1/staff/pos/registers/{$register['id']}/shifts", [
            'opening_float_amount_minor' => Money::toMinor(5000),
        ])->assertCreated()->json('data');

        $lookup = $this->getJson("/api/v1/staff/pos/shifts/{$shift['id']}/lookup?code=SKU-B2B-1")
            ->assertOk()
            ->json('data');
        $this->assertSame(10, $lookup['available']);

        $cart = $this->postJson("/api/v1/staff/pos/shifts/{$shift['id']}/carts")
            ->assertCreated()
            ->json('data');

        $this->postJson("/api/v1/staff/pos/carts/{$cart['id']}/lines", [
            'code' => '8901001001001',
            'quantity' => 2,
        ])->assertOk()->assertJsonPath('data.total_amount_minor', Money::toMinor(2000));

        $sale = $this->postJson("/api/v1/staff/pos/carts/{$cart['id']}/checkout", [
            'payment_method' => 'cash',
            'amount_tendered_minor' => Money::toMinor(5000),
            'idempotency_key' => 'pos-chk-1',
        ])->assertCreated()
            ->assertJsonPath('data.change_amount_minor', Money::toMinor(3000))
            ->json('data');

        $this->getJson("/api/v1/staff/pos/sales/{$sale['id']}/receipt")
            ->assertOk()
            ->assertJsonPath('data.receipt_number', $sale['receipt_number']);

        $balance = InventoryBalance::query()->first();
        $this->assertSame(8, (int) $balance->on_hand);
        $this->assertSame(0, (int) $balance->reserved);

        $this->assertSame('pos', Order::query()->find($sale['order_id'])->channel);

        // Idempotent checkout
        $again = $this->postJson("/api/v1/staff/pos/carts/{$cart['id']}/checkout", [
            'payment_method' => 'cash',
            'amount_tendered_minor' => Money::toMinor(5000),
            'idempotency_key' => 'pos-chk-1',
        ])->assertCreated()->json('data');
        $this->assertSame($sale['id'], $again['id']);

        $ret = $this->postJson("/api/v1/staff/pos/sales/{$sale['id']}/returns", [
            'pos_shift_id' => $shift['id'],
            'type' => 'return',
            'reason' => 'Customer changed mind',
            'lines' => [
                ['product_variant_id' => $variant->id, 'quantity' => 1],
            ],
        ])->assertCreated()->json('data');
        $this->assertSame(Money::toMinor(1000), $ret['refund_amount_minor']);
        $this->assertSame(9, (int) InventoryBalance::query()->value('on_hand'));

        $closed = $this->postJson("/api/v1/staff/pos/shifts/{$shift['id']}/close", [
            'counted_cash_amount_minor' => Money::toMinor(6000),
            'notes' => 'Till counted',
        ])->assertOk()->json('data');

        // expected = float 5000 + cash sale 2000 - refund 1000 = 6000
        $this->assertSame(Money::toMinor(6000), $closed['expected_cash_amount_minor']);
        $this->assertSame(0, $closed['cash_variance_amount_minor']);
        $this->assertSame('closed', $closed['status']);

        // Offline sync rejects when insufficient stock (must not silently bypass)
        $shift2 = $this->postJson("/api/v1/staff/pos/registers/{$register['id']}/shifts", [
            'opening_float_amount_minor' => 0,
        ])->assertCreated()->json('data');

        InventoryBalance::query()->update(['on_hand' => 0, 'reserved' => 0]);

        $offline = $this->postJson('/api/v1/staff/pos/offline/sync', [
            'client_event_id' => 'offline-evt-1',
            'pos_register_id' => $register['id'],
            'event_type' => 'sale',
            'payload' => [
                'lines' => [['sku' => 'SKU-B2B-1', 'quantity' => 1]],
                'payment_method' => 'cash',
                'amount_tendered_minor' => Money::toMinor(1000),
            ],
        ])->assertStatus(422)->json('data');

        $this->assertSame('rejected', $offline['status']);
        $this->assertNotEmpty($offline['rejection_reason']);
        $this->assertSame(1, PosOfflineSyncLog::query()->count());
        $this->assertSame(0, PosSale::query()->where('is_offline_origin', true)->count());

        // Support can operate POS but cannot manage registers or approve quotes
        $support = User::factory()->staff(StaffRole::Support)->create();
        $this->actingAs($support);
        $this->postJson('/api/v1/staff/pos/registers', [
            'code' => 'REG-X',
            'name' => 'Blocked',
            'warehouse_id' => $warehouse->id,
        ])->assertForbidden();

        $this->getJson('/api/v1/staff/b2b/companies')->assertOk();
        $this->postJson('/api/v1/staff/b2b/companies', ['name' => 'Nope'])->assertForbidden();
    }

    public function test_credit_limit_blocks_conversion_when_exceeded(): void
    {
        ['variant' => $variant, 'manager' => $manager, 'warehouse' => $warehouse] = $this->seedCatalog();
        $this->actingAs($manager);

        $company = $this->postJson('/api/v1/staff/b2b/companies', [
            'name' => 'Tight Credit Co',
            'credit_limit_amount_minor' => Money::toMinor(500),
        ])->assertCreated()->json('data');

        $rfq = $this->postJson('/api/v1/staff/b2b/rfqs', [
            'company_id' => $company['id'],
            'lines' => [['product_variant_id' => $variant->id, 'quantity' => 2]],
        ])->assertCreated()->json('data');

        $quote = $this->postJson("/api/v1/staff/b2b/rfqs/{$rfq['id']}/quotations", [
            'lines' => [[
                'product_variant_id' => $variant->id,
                'quantity' => 2,
                'unit_price_amount_minor' => Money::toMinor(1000),
            ]],
        ])->assertCreated()->json('data');

        $this->postJson("/api/v1/staff/b2b/quotations/{$quote['id']}/submit")->assertOk();
        $this->postJson("/api/v1/staff/b2b/quotations/{$quote['id']}/approve")->assertOk();
        $this->postJson("/api/v1/staff/b2b/quotations/{$quote['id']}/send")->assertOk();
        $this->postJson("/api/v1/staff/b2b/quotations/{$quote['id']}/accept")->assertOk();

        $this->postJson("/api/v1/staff/b2b/quotations/{$quote['id']}/convert", [
            'warehouse_id' => $warehouse->id,
            'idempotency_key' => 'over-limit-1',
        ])->assertStatus(422)->assertJsonPath('code', 'credit_limit_exceeded');
    }
}
