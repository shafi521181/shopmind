<?php

namespace Tests\Feature\Api\V1\Admin;

use App\Enums\StaffRole;
use App\Models\Brand;
use App\Models\Category;
use App\Models\InventoryBalance;
use App\Models\Invoice;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\PaymentAttempt;
use App\Models\PaymentTransaction;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\User;
use App\Models\Warehouse;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class M6CommerceOperationsTest extends TestCase
{
    use RefreshDatabase;

    private function manager(): User
    {
        return User::factory()->staff(StaffRole::Manager)->create();
    }

    private function support(): User
    {
        return User::factory()->staff(StaffRole::Support)->create();
    }

    public function test_order_notes_packing_slip_fulfillment_and_payment_guards(): void
    {
        $support = $this->support();
        $manager = $this->manager();

        $customer = User::factory()->create(['name' => 'Buyer One']);
        $warehouse = Warehouse::query()->create(['code' => 'WH-M6', 'name' => 'Dhaka Main', 'status' => 'active', 'is_default' => true]);
        $product = Product::factory()->create(['name' => 'M6 Widget']);
        $variant = ProductVariant::factory()->create([
            'product_id' => $product->id,
            'sku' => 'M6-ORD-1',
            'is_default' => true,
            'price_amount_minor' => 50000,
        ]);
        InventoryBalance::query()->create([
            'warehouse_id' => $warehouse->id,
            'product_variant_id' => $variant->id,
            'on_hand' => 10,
            'reserved' => 0,
        ]);

        $order = Order::factory()->create([
            'order_number' => 'SM-M6-1001',
            'user_id' => $customer->id,
            'warehouse_id' => $warehouse->id,
            'status' => 'placed',
            'payment_status' => 'pending',
            'total_amount_minor' => 50000,
        ]);
        $item = OrderItem::query()->create([
            'order_id' => $order->id,
            'product_variant_id' => $variant->id,
            'sku' => $variant->sku,
            'name_snapshot' => $variant->name,
            'quantity' => 1,
            'unit_price_amount_minor' => 50000,
            'line_total_amount_minor' => 50000,
            'currency_code' => 'BDT',
        ]);
        $reservation = app(\App\Services\Inventory\ReservationService::class)->reserve([
            'warehouse_id' => $warehouse->id,
            'product_variant_id' => $variant->id,
            'quantity' => 1,
            'owner_type' => 'order',
            'owner_id' => $order->id,
            'idempotency_key' => 'm6-reserve-'.$order->id,
        ]);
        $item->update(['inventory_reservation_id' => $reservation->id]);

        // Support lacks finance.manage -> cannot override payment_status
        $this->actingAs($support);
        $this->postJson("/api/v1/staff/orders/{$order->order_number}/payment-status", [
            'payment_status' => 'paid',
        ])->assertForbidden();

        // Manager can add notes, view packing slip, allocate -> pick -> pack -> dispatch -> deliver
        $this->actingAs($manager);
        $this->postJson("/api/v1/staff/orders/{$order->order_number}/notes", [
            'note' => 'Verify recipient phone before dispatch',
        ])->assertCreated();

        $this->getJson("/api/v1/staff/orders/{$order->order_number}/packing-slip")
            ->assertOk()
            ->assertJsonPath('data.order_number', 'SM-M6-1001');

        $this->postJson("/api/v1/staff/orders/{$order->order_number}/confirm")->assertOk();
        $this->postJson("/api/v1/staff/orders/{$order->order_number}/allocate")->assertOk();
        $task = $this->postJson("/api/v1/staff/orders/{$order->order_number}/pick-tasks")->assertCreated()->json('data');
        // Duplicate open pick task blocked
        $this->postJson("/api/v1/staff/orders/{$order->order_number}/pick-tasks")->assertStatus(422);

        $this->postJson("/api/v1/staff/orders/pick-tasks/{$task['id']}/complete", [
            'picks' => [['pick_task_line_id' => $task['lines'][0]['id'], 'quantity_picked' => 1]],
        ])->assertOk();

        $shipment = $this->postJson("/api/v1/staff/orders/{$order->order_number}/pack", [
            'pick_task_id' => $task['id'],
            'carrier_code' => 'pathao',
            'packages' => [[
                'package_code' => 'PKG-M6-1',
                'items' => [['order_item_id' => $item->id, 'quantity' => 1]],
            ]],
        ])->assertCreated()->json('data');

        $this->postJson("/api/v1/staff/orders/shipments/{$shipment['id']}/dispatch")->assertOk();
        $this->postJson("/api/v1/staff/orders/shipments/{$shipment['id']}/deliver")
            ->assertOk()
            ->assertJsonPath('data.status', 'delivered');

        $this->getJson("/api/v1/staff/orders/{$order->order_number}")
            ->assertOk()
            ->assertJsonPath('data.status', 'delivered')
            ->assertJsonCount(1, 'data.notes');

        // Cancelled order cannot be marked paid
        $cancelled = Order::factory()->create([
            'order_number' => 'SM-M6-CANCEL',
            'user_id' => $customer->id,
            'status' => 'cancelled',
            'payment_status' => 'pending',
        ]);
        $this->postJson("/api/v1/staff/orders/{$cancelled->order_number}/payment-status", [
            'payment_status' => 'paid',
        ])->assertStatus(422);
    }

    public function test_customers_privacy_notes_addresses_status_and_export(): void
    {
        $manager = $this->manager();
        $customer = User::factory()->create(['name' => 'CRM User', 'email' => 'crm-m6@example.com']);

        $this->actingAs($manager);
        // Staff ID rejected by CRM customer guard
        $this->getJson("/api/v1/staff/crm/customers/{$manager->id}/360")->assertNotFound();

        $this->postJson("/api/v1/staff/crm/customers/{$customer->id}/notes", [
            'note' => 'VIP delivery preference',
        ])->assertCreated();

        $addr = $this->postJson("/api/v1/staff/crm/customers/{$customer->id}/addresses", [
            'label' => 'Office',
            'name' => 'CRM User',
            'phone' => '01711112222',
            'line1' => 'Road 12, Banani',
            'district' => 'Dhaka',
            'division' => 'Dhaka',
            'is_default_shipping' => true,
        ])->assertCreated()->json('data');

        $this->postJson("/api/v1/staff/crm/customers/{$customer->id}/status", [
            'status' => 'suspended',
            'reason' => 'Fraud check',
        ])->assertOk()->assertJsonPath('data.status', 'suspended');

        $this->getJson("/api/v1/staff/crm/customers/{$customer->id}/360")
            ->assertOk()
            ->assertJsonCount(1, 'data.notes')
            ->assertJsonCount(1, 'data.addresses');

        $this->deleteJson("/api/v1/staff/crm/customers/{$customer->id}/addresses/{$addr['id']}")->assertOk();
        $this->getJson('/api/v1/staff/crm/customers/export')->assertOk();
    }

    public function test_categories_brands_and_attribute_groups_guards(): void
    {
        $this->actingAs($this->manager());

        $cat = $this->postJson('/api/v1/staff/catalog/categories', [
            'name' => 'Audio Gear',
            'seo_title' => 'Audio Gear SEO',
        ])->assertCreated()->json('data');

        $brand = $this->postJson('/api/v1/staff/catalog/brands', [
            'name' => 'SonicLab',
            'website_url' => 'https://soniclab.example.com',
            'seo_title' => 'SonicLab SEO',
        ])->assertCreated()->json('data');

        // Duplicate brand name rejected
        $this->postJson('/api/v1/staff/catalog/brands', ['name' => 'soniclab'])->assertStatus(422);

        Product::factory()->create([
            'category_id' => $cat['id'],
            'brand_id' => $brand['id'],
        ]);

        // Protected deletes when products exist
        $this->deleteJson("/api/v1/staff/catalog/categories/{$cat['id']}")->assertStatus(422);
        $this->deleteJson("/api/v1/staff/catalog/brands/{$brand['id']}")->assertStatus(422);

        $this->getJson('/api/v1/staff/catalog/categories?light=1')->assertOk();
        $this->putJson("/api/v1/staff/catalog/categories/{$cat['id']}/attributes", [
            'attributes' => [],
        ])->assertOk();
        $this->postJson('/api/v1/staff/catalog/categories/bulk-visibility', [
            'ids' => [$cat['id']],
            'is_active' => false,
        ])->assertOk()->assertJsonPath('data.updated', 1);

        $group = $this->postJson('/api/v1/staff/catalog/attribute-groups', [
            'name' => 'Physical',
        ])->assertCreated()->json('data');

        $attr = $this->postJson('/api/v1/staff/catalog/attributes', [
            'name' => 'Color',
            'attribute_group_id' => $group['id'],
            'type' => 'enum',
            'input_type' => 'swatch',
            'is_variant_axis' => true,
            'options' => [
                ['value' => 'black', 'label' => 'Midnight Black'],
            ],
        ])->assertCreated()->json('data');

        $firstOptionId = $attr['options'][0]['id'];
        $updatedAttr = $this->patchJson("/api/v1/staff/catalog/attributes/{$attr['id']}", [
            'options' => [
                ['value' => 'black', 'label' => 'Obsidian Black'],
                ['value' => 'silver', 'label' => 'Silver'],
            ],
        ])->assertOk()->json('data');
        $this->assertSame($firstOptionId, $updatedAttr['options'][0]['id']);
    }

    public function test_inventory_suppliers_promotions_and_finance_details(): void
    {
        $manager = $this->manager();
        $support = $this->support();
        $this->actingAs($manager);

        $warehouse = Warehouse::query()->create([
            'code' => 'WH-OPS',
            'name' => 'Ops Hub',
            'status' => 'active',
        ]);
        $product = Product::factory()->create(['name' => 'Ops Item']);
        $variant = ProductVariant::factory()->create([
            'product_id' => $product->id,
            'sku' => 'OPS-SKU-1',
            'is_default' => true,
            'price_amount_minor' => 20000,
        ]);

        $this->patchJson("/api/v1/staff/inventory/warehouses/{$warehouse->id}", [
            'address' => 'Plot 9, Tejgaon',
            'phone' => '01700001111',
        ])->assertOk()->assertJsonPath('data.address', 'Plot 9, Tejgaon');

        $this->postJson('/api/v1/staff/inventory/adjustments', [
            'warehouse_id' => $warehouse->id,
            'product_variant_id' => $variant->id,
            'quantity_delta' => 15,
            'reason_code' => 'opening_stock',
        ])->assertCreated();

        $this->getJson('/api/v1/staff/inventory/balances?q=OPS-SKU-1')
            ->assertOk()
            ->assertJsonPath('data.0.available', 15);
        $this->getJson('/api/v1/staff/inventory/variants/lookup?q=OPS-SKU-1')->assertOk();
        $this->getJson('/api/v1/staff/inventory/balances/export')->assertOk();

        $supplier = $this->postJson('/api/v1/staff/inventory/suppliers', [
            'name' => 'Acme Supply BD',
            'contact_name' => 'Tariq',
            'payment_terms' => 'Net 30',
        ])->assertCreated()->json('data');

        $this->putJson("/api/v1/staff/inventory/suppliers/{$supplier['id']}/variants", [
            'variants' => [[
                'product_variant_id' => $variant->id,
                'supplier_sku' => 'SUP-001',
                'unit_cost_amount_minor' => 12000,
                'lead_time_days' => 5,
                'is_preferred' => true,
            ]],
        ])->assertOk()->assertJsonCount(1, 'data.variants');
        $this->putJson("/api/v1/staff/inventory/suppliers/{$supplier['id']}/variants", [
            'variants' => [],
        ])->assertOk()->assertJsonCount(0, 'data.variants');

        // Promotions & Coupons
        $this->postJson('/api/v1/staff/promotions/coupons', [
            'code' => 'BADPCT',
            'discount_type' => 'percent_off',
            'discount_value' => 150,
        ])->assertStatus(422);

        $coupon = $this->postJson('/api/v1/staff/promotions/coupons', [
            'code' => 'M6SAVE10',
            'discount_type' => 'percent_off',
            'discount_value' => 10,
            'requires_approval' => false,
        ])->assertCreated()->json('data');

        $this->patchJson("/api/v1/staff/promotions/coupons/{$coupon['id']}", [
            'discount_value' => 15,
        ])->assertOk()->assertJsonPath('data.discount_value', 15);

        $this->postJson('/api/v1/promotions/quote', [
            'subtotal_amount_minor' => 100000,
            'coupon_code' => 'M6SAVE10',
        ])->assertOk()->assertJsonPath('data.coupon_discount_amount_minor', 15000);

        $this->postJson('/api/v1/staff/promotions/coupons/bulk-status', [
            'ids' => [$coupon['id']],
            'enabled' => false,
        ])->assertOk()->assertJsonPath('data.updated', 1);

        // Finance read-only details + secret masking + RBAC
        $order = Order::factory()->create(['order_number' => 'SM-FIN-1']);
        $attempt = PaymentAttempt::query()->create([
            'attempt_ref' => 'ATT-M6-1',
            'idempotency_key' => 'att-m6-1',
            'order_id' => $order->id,
            'provider' => 'sslcommerz',
            'method_code' => 'sslcommerz',
            'status' => 'succeeded',
            'currency_code' => 'BDT',
            'amount_minor' => 10000,
            'attempted_at' => now(),
        ]);
        $tx = PaymentTransaction::query()->create([
            'transaction_ref' => 'TX-M6-1',
            'idempotency_key' => 'tx-m6-1',
            'payment_attempt_id' => $attempt->id,
            'order_id' => $order->id,
            'type' => 'capture',
            'status' => 'succeeded',
            'is_sandbox' => true,
            'currency_code' => 'BDT',
            'amount_minor' => 10000,
            'provider_txn_id' => 'PROV-123',
            'raw_provider_payload' => ['trxID' => 'PROV-123', 'app_secret' => 'MUST_HIDE', 'signature' => 'HIDE'],
            'posted_at' => now(),
        ]);
        $inv = Invoice::query()->create([
            'invoice_number' => 'INV-M6-1',
            'order_id' => $order->id,
            'status' => 'issued',
            'currency_code' => 'BDT',
            'subtotal_amount_minor' => 10000,
            'tax_amount_minor' => 0,
            'total_amount_minor' => 10000,
            'issue_date' => now()->toDateString(),
        ]);

        $txDetail = $this->getJson("/api/v1/staff/finance/transactions/{$tx->id}")
            ->assertOk()
            ->assertJsonPath('data.order.order_number', 'SM-FIN-1');
        $this->assertArrayNotHasKey('app_secret', $txDetail->json('data.safe_payload'));
        $this->assertArrayNotHasKey('signature', $txDetail->json('data.safe_payload'));

        $this->getJson("/api/v1/staff/finance/invoices/{$inv->id}")
            ->assertOk()
            ->assertJsonPath('data.invoice_number', 'INV-M6-1');

        $this->actingAs($support);
        $this->getJson("/api/v1/staff/finance/transactions/{$tx->id}")->assertForbidden();
    }
}
