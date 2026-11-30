<?php

namespace Tests\Feature\Api\V1\Pos;

use App\Enums\StaffRole;
use App\Models\Attribute;
use App\Models\AttributeOption;
use App\Models\AuditEvent;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Coupon;
use App\Models\CouponRedemption;
use App\Models\InventoryBalance;
use App\Models\InventoryMovement;
use App\Models\Order;
use App\Models\PaymentAttempt;
use App\Models\PosSale;
use App\Models\Product;
use App\Models\ProductAttributeValue;
use App\Models\ProductVariant;
use App\Models\User;
use App\Models\Warehouse;
use App\Support\Money;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class F1_3PosTerminalTest extends TestCase
{
    use RefreshDatabase;

    private User $manager;

    private Warehouse $warehouse;

    private ProductVariant $simple;

    private ProductVariant $blackM;

    private ProductVariant $blackL;

    private ProductVariant $whiteM;

    private Product $shirt;

    private Category $category;

    private Brand $brand;

    /** @var array<string, mixed> */
    private array $shift;

    /** @var array<string, mixed> */
    private array $register;

    protected function setUp(): void
    {
        parent::setUp();

        $this->manager = User::factory()->staff(StaffRole::Manager)->create(['name' => 'Rafi Manager']);
        $this->warehouse = Warehouse::factory()->create(['code' => 'WH-F13', 'is_default' => true, 'status' => 'active']);
        $this->category = Category::factory()->create(['name' => 'Apparel', 'is_active' => true]);
        $this->brand = Brand::factory()->create(['name' => 'Aarong Test', 'is_active' => true]);
        $otherBrand = Brand::factory()->create(['name' => 'Other Brand', 'is_active' => true]);

        $mug = Product::factory()->create([
            'name' => 'Clay Mug', 'status' => 'published', 'published_at' => now()->subHour(),
            'brand_id' => $otherBrand->id, 'category_id' => null,
        ]);
        $this->simple = ProductVariant::factory()->create([
            'product_id' => $mug->id, 'sku' => 'F13-MUG', 'barcode' => '8900000013001',
            'price_amount_minor' => Money::toMinor(500), 'status' => 'active', 'is_default' => true, 'name' => 'Default',
        ]);

        $this->shirt = Product::factory()->create([
            'name' => 'Cotton Panjabi', 'status' => 'published', 'published_at' => now()->subHour(),
            'brand_id' => $this->brand->id, 'category_id' => $this->category->id,
        ]);
        $color = Attribute::query()->create(['code' => 'f13_color', 'name' => 'Color', 'type' => 'enum', 'is_variant_axis' => true]);
        $size = Attribute::query()->create(['code' => 'f13_size', 'name' => 'Size', 'type' => 'enum', 'is_variant_axis' => true]);
        $black = AttributeOption::query()->create(['attribute_id' => $color->id, 'value' => 'black', 'label' => 'Black']);
        $white = AttributeOption::query()->create(['attribute_id' => $color->id, 'value' => 'white', 'label' => 'White']);
        $m = AttributeOption::query()->create(['attribute_id' => $size->id, 'value' => 'm', 'label' => 'M']);
        $l = AttributeOption::query()->create(['attribute_id' => $size->id, 'value' => 'l', 'label' => 'L']);

        $make = function (string $sku, int $price, array $options) use ($color, $size) {
            $v = ProductVariant::factory()->create([
                'product_id' => $this->shirt->id, 'sku' => $sku, 'barcode' => null,
                'price_amount_minor' => Money::toMinor($price), 'status' => 'active', 'is_default' => false,
            ]);
            foreach ([[$color, $options[0]], [$size, $options[1]]] as [$attr, $opt]) {
                ProductAttributeValue::query()->create([
                    'product_id' => $this->shirt->id, 'product_variant_id' => $v->id,
                    'attribute_id' => $attr->id, 'attribute_option_id' => $opt->id,
                ]);
            }

            return $v;
        };
        $this->blackM = $make('F13-PJ-BLK-M', 2000, [$black, $m]);
        $this->blackL = $make('F13-PJ-BLK-L', 2000, [$black, $l]);
        $this->whiteM = $make('F13-PJ-WHT-M', 2200, [$white, $m]);

        foreach ([[$this->simple, 20], [$this->blackM, 5], [$this->blackL, 0], [$this->whiteM, 3]] as [$variant, $qty]) {
            InventoryBalance::factory()->create([
                'warehouse_id' => $this->warehouse->id, 'product_variant_id' => $variant->id,
                'on_hand' => $qty, 'reserved' => 0,
            ]);
        }

        $this->actingAs($this->manager);
        $this->register = $this->postJson('/api/v1/staff/pos/registers', [
            'code' => 'F13-REG', 'name' => 'Counter 1', 'warehouse_id' => $this->warehouse->id,
        ])->assertCreated()->json('data');
        $this->shift = $this->postJson("/api/v1/staff/pos/registers/{$this->register['id']}/shifts", [
            'opening_float_amount_minor' => Money::toMinor(1000),
        ])->assertCreated()->json('data');
    }

    private function openCart(): array
    {
        return $this->postJson("/api/v1/staff/pos/shifts/{$this->shift['id']}/carts")->assertCreated()->json('data');
    }

    public function test_search_filters_paginate_and_report_register_stock(): void
    {
        $base = "/api/v1/staff/pos/shifts/{$this->shift['id']}/products";

        $all = $this->getJson($base.'?per_page=1')->assertOk()->json('data');
        $this->assertSame(2, $all['total']);
        $this->assertCount(1, $all['data']);

        $byName = $this->getJson($base.'?q=panjabi')->assertOk()->json('data.data');
        $this->assertCount(1, $byName);
        $this->assertSame('Cotton Panjabi', $byName[0]['name']);
        $this->assertTrue($byName[0]['has_variants']);
        $this->assertNull($byName[0]['default_variant_id']);
        $this->assertSame(8, $byName[0]['available']);
        $this->assertSame(Money::toMinor(2000), $byName[0]['price_min_amount_minor']);
        $this->assertSame(Money::toMinor(2200), $byName[0]['price_max_amount_minor']);

        $bySku = $this->getJson($base.'?q=F13-MUG')->assertOk()->json('data.data');
        $this->assertSame([$this->simple->id], array_column($bySku, 'default_variant_id'));

        $byBarcode = $this->getJson($base.'?q=8900000013001')->assertOk()->json('data.data');
        $this->assertSame('Clay Mug', $byBarcode[0]['name']);

        $byCategory = $this->getJson($base.'?category_id='.$this->category->id)->assertOk()->json('data.data');
        $this->assertSame(['Cotton Panjabi'], array_column($byCategory, 'name'));

        $byBrand = $this->getJson($base.'?brand_id='.$this->brand->id)->assertOk()->json('data.data');
        $this->assertSame(['Cotton Panjabi'], array_column($byBrand, 'name'));

        $filters = $this->getJson('/api/v1/staff/pos/catalog-filters')->assertOk()->json('data');
        $this->assertContains('Apparel', array_column($filters['categories'], 'name'));
        $this->assertContains('Aarong Test', array_column($filters['brands'], 'name'));
    }

    public function test_variant_selector_exposes_axes_stock_and_rejects_unavailable(): void
    {
        $detail = $this->getJson("/api/v1/staff/pos/shifts/{$this->shift['id']}/products/{$this->shirt->id}")
            ->assertOk()->json('data');

        $this->assertSame(['Color', 'Size'], array_column($detail['axes'], 'name'));
        $this->assertSame(['Black', 'White'], array_column($detail['axes'][0]['options'], 'label'));
        $byId = collect($detail['variants'])->keyBy('id');
        $this->assertSame(0, $byId[$this->blackL->id]['available']);
        $this->assertSame('Color: Black · Size: M', $byId[$this->blackM->id]['label']);

        $cart = $this->openCart();
        $this->postJson("/api/v1/staff/pos/carts/{$cart['id']}/lines", ['product_variant_id' => $this->blackL->id, 'quantity' => 1])
            ->assertStatus(422)->assertJsonPath('code', 'insufficient_stock');

        $this->whiteM->update(['status' => 'inactive']);
        $this->postJson("/api/v1/staff/pos/carts/{$cart['id']}/lines", ['product_variant_id' => $this->whiteM->id, 'quantity' => 1])
            ->assertStatus(422)->assertJsonPath('code', 'variant_unavailable');

        $added = $this->postJson("/api/v1/staff/pos/carts/{$cart['id']}/lines", ['product_variant_id' => $this->blackM->id, 'quantity' => 1])
            ->assertOk()->json('data');
        $this->assertSame('Color: Black · Size: M', $added['lines'][0]['variant_label']);
        $this->blackM->update(['name' => 'Black / M']);
        $second = $this->postJson("/api/v1/staff/pos/carts/{$this->openCart()['id']}/lines", ['product_variant_id' => $this->blackM->id, 'quantity' => 1])
            ->assertOk()->json('data');
        $this->assertSame('Cotton Panjabi — Black / M', $second['lines'][0]['name_snapshot']);
    }

    public function test_cart_quantity_remove_clear_and_stock_validation(): void
    {
        $cart = $this->openCart();
        $url = "/api/v1/staff/pos/carts/{$cart['id']}";

        $data = $this->postJson($url.'/lines', ['code' => 'F13-MUG', 'quantity' => 2])->assertOk()->json('data');
        $this->postJson($url.'/lines', ['code' => '8900000013001', 'quantity' => 1])->assertOk()
            ->assertJsonPath('data.lines.0.quantity', 3)
            ->assertJsonPath('data.subtotal_amount_minor', Money::toMinor(1500));
        $lineId = $data['lines'][0]['id'];

        $this->patchJson("{$url}/lines/{$lineId}", ['quantity' => 21])->assertStatus(422)->assertJsonPath('code', 'insufficient_stock');
        $this->patchJson("{$url}/lines/{$lineId}", ['quantity' => 0])->assertStatus(422);
        $this->patchJson("{$url}/lines/{$lineId}", ['quantity' => 4])->assertOk()
            ->assertJsonPath('data.total_amount_minor', Money::toMinor(2000));

        $withShirt = $this->postJson($url.'/lines', ['product_variant_id' => $this->blackM->id, 'quantity' => 1])->assertOk()->json('data');
        $shirtLine = collect($withShirt['lines'])->firstWhere('sku', 'F13-PJ-BLK-M');
        $this->deleteJson("{$url}/lines/{$shirtLine['id']}")->assertOk()->assertJsonCount(1, 'data.lines');

        $other = $this->openCart();
        $this->patchJson("/api/v1/staff/pos/carts/{$other['id']}/lines/{$lineId}", ['quantity' => 1])->assertNotFound();

        $this->deleteJson($url.'/lines')->assertOk()
            ->assertJsonCount(0, 'data.lines')
            ->assertJsonPath('data.total_amount_minor', 0);
        $this->assertTrue(AuditEvent::query()->where('action', 'pos.cart.cleared')->exists());
    }

    public function test_customer_attach_is_masked_and_walk_in_allowed(): void
    {
        $customer = User::factory()->create(['name' => 'Nusrat Jahan', 'email' => 'nusrat@example.com', 'phone' => '01711223344']);
        $staff = User::factory()->staff(StaffRole::Support)->create(['name' => 'Staff Person']);

        $found = $this->getJson('/api/v1/staff/pos/customers?q=nusrat')->assertOk()->json('data');
        $this->assertCount(1, $found);
        $this->assertSame('nu****@example.com', $found[0]['email_masked']);
        $this->assertStringNotContainsString('11223344', (string) $found[0]['phone_masked']);
        $this->assertArrayNotHasKey('email', $found[0]);
        $this->getJson('/api/v1/staff/pos/customers?q=Staff')->assertOk()->assertJsonCount(0, 'data');

        $cart = $this->openCart();
        $this->assertNull($cart['customer']);
        $this->putJson("/api/v1/staff/pos/carts/{$cart['id']}/customer", ['customer_user_id' => $staff->id])
            ->assertStatus(422)->assertJsonPath('code', 'customer_invalid');
        $this->putJson("/api/v1/staff/pos/carts/{$cart['id']}/customer", ['customer_user_id' => $customer->id])
            ->assertOk()->assertJsonPath('data.customer.name', 'Nusrat Jahan');

        $this->postJson("/api/v1/staff/pos/carts/{$cart['id']}/lines", ['code' => 'F13-MUG', 'quantity' => 1])->assertOk();
        $sale = $this->postJson("/api/v1/staff/pos/carts/{$cart['id']}/checkout", [
            'payment_method' => 'cash', 'amount_tendered_minor' => Money::toMinor(500), 'idempotency_key' => 'f13-cust-1',
        ])->assertCreated()->json('data');

        $this->assertSame($customer->id, Order::query()->find($sale['order_id'])->user_id);
        $receipt = $this->getJson("/api/v1/staff/pos/sales/{$sale['id']}/receipt")->assertOk()->json('data.payload');
        $this->assertSame('Nusrat J.', $receipt['customer_label']);
        $this->assertStringNotContainsString('nusrat@example.com', json_encode($receipt));
    }

    public function test_discounts_pos_coupon_manual_discount_rbac_and_cap(): void
    {
        Coupon::query()->create(['code' => 'POS10', 'status' => 'active', 'discount_type' => 'percent_off', 'discount_value' => 10, 'eligibility' => ['channels' => ['pos']]]);
        Coupon::query()->create(['code' => 'WEBONLY', 'status' => 'active', 'discount_type' => 'fixed_off', 'discount_value' => Money::toMinor(100)]);

        $cart = $this->openCart();
        $url = "/api/v1/staff/pos/carts/{$cart['id']}";
        $this->postJson($url.'/lines', ['code' => 'F13-MUG', 'quantity' => 4])->assertOk(); // 2000

        $this->postJson($url.'/coupon', ['code' => 'WEBONLY'])->assertStatus(422)->assertJsonPath('code', 'coupon_channel_ineligible');
        $this->postJson($url.'/coupon', ['code' => 'NOPE'])->assertStatus(422);
        $this->getJson($url)->assertOk()->assertJsonPath('data.coupon_code', null);

        $this->postJson($url.'/coupon', ['code' => 'pos10'])->assertOk()
            ->assertJsonPath('data.coupon_code', 'POS10')
            ->assertJsonPath('data.coupon_discount_amount_minor', Money::toMinor(200))
            ->assertJsonPath('data.total_amount_minor', Money::toMinor(1800));

        // Support cannot apply manual discounts.
        $support = User::factory()->staff(StaffRole::Support)->create();
        $this->actingAs($support);
        $this->postJson($url.'/manual-discount', ['type' => 'fixed', 'value' => Money::toMinor(100), 'reason' => 'Loyal'])
            ->assertStatus(403)->assertJsonPath('code', 'manual_discount_forbidden');
        $this->getJson($url)->assertOk()->assertJsonPath('data.permissions.manual_discount', false);

        $this->actingAs($this->manager);
        $this->postJson($url.'/manual-discount', ['type' => 'percent', 'value' => 2500, 'reason' => 'Too much'])
            ->assertStatus(422)->assertJsonPath('code', 'manual_discount_exceeds_limit');
        $this->postJson($url.'/manual-discount', ['type' => 'fixed', 'value' => Money::toMinor(100), 'reason' => ''])
            ->assertStatus(422);
        $this->postJson($url.'/manual-discount', ['type' => 'fixed', 'value' => Money::toMinor(100), 'reason' => 'Damaged box'])
            ->assertOk()
            ->assertJsonPath('data.manual_discount_amount_minor', Money::toMinor(100))
            ->assertJsonPath('data.discount_amount_minor', Money::toMinor(300))
            ->assertJsonPath('data.total_amount_minor', Money::toMinor(1700));
        $this->assertTrue(AuditEvent::query()->where('action', 'pos.cart.manual_discount_applied')->exists());

        config(['shopmind.commerce.tax_rate_bps' => 500]);
        $taxed = $this->getJson($url)->assertOk()->json('data');
        $this->assertSame(Money::toMinor(85), $taxed['tax_amount_minor']);
        $this->assertSame(Money::toMinor(1785), $taxed['total_amount_minor']);

        $sale = $this->postJson($url.'/checkout', [
            'payment_method' => 'cash', 'amount_tendered_minor' => Money::toMinor(2000),
            'idempotency_key' => 'f13-disc-1', 'expected_total_amount_minor' => Money::toMinor(1785),
        ])->assertCreated()->json('data');

        $order = Order::query()->find($sale['order_id']);
        $this->assertSame(Money::toMinor(300), (int) $order->discount_amount_minor);
        $this->assertSame(Money::toMinor(85), (int) $order->tax_amount_minor);
        $this->assertSame('POS10', $order->coupon_code);
        $this->assertSame(1, CouponRedemption::query()->where('order_id', $order->id)->count());
        $this->assertSame(1, (int) Coupon::query()->where('code', 'POS10')->value('redemption_count'));

        $receipt = $this->getJson("/api/v1/staff/pos/sales/{$sale['id']}/receipt")->assertOk()->json('data.payload');
        $this->assertSame(['Coupon POS10', 'Store discount'], array_column($receipt['discounts'], 'label'));
        $this->assertSame(Money::toMinor(85), $receipt['tax_amount_minor']);
    }

    public function test_pos_coupon_is_not_valid_on_web_checkout_engine(): void
    {
        Coupon::query()->create(['code' => 'POSONLY', 'status' => 'active', 'discount_type' => 'fixed_off', 'discount_value' => 100, 'eligibility' => ['channels' => ['pos']]]);
        $engine = app(\App\Services\Promotions\PromotionEngine::class);

        $this->expectException(\App\Exceptions\DomainException::class);
        $engine->quote(10000, ['coupon_code' => 'POSONLY']);
    }

    public function test_electronic_payments_are_rejected_without_creating_paid_records(): void
    {
        $cart = $this->openCart();
        $this->postJson("/api/v1/staff/pos/carts/{$cart['id']}/lines", ['code' => 'F13-MUG', 'quantity' => 1])->assertOk();

        $methods = collect($this->getJson('/api/v1/staff/pos/payment-methods')->assertOk()->json('data'))->keyBy('code');
        $this->assertTrue($methods['cash']['available']);
        $this->assertFalse($methods['card']['available']);
        $this->assertFalse($methods['mobile_wallet']['available']);
        $this->assertNotEmpty($methods['mobile_wallet']['reason']);

        foreach (['card', 'mobile_wallet'] as $method) {
            $this->postJson("/api/v1/staff/pos/carts/{$cart['id']}/checkout", ['payment_method' => $method, 'idempotency_key' => "f13-{$method}"])
                ->assertStatus(422)->assertJsonPath('code', 'payment_method_unavailable');
        }
        $this->postJson("/api/v1/staff/pos/carts/{$cart['id']}/checkout", ['payment_method' => 'bitcoin'])
            ->assertStatus(422)->assertJsonPath('code', 'invalid_payment_method');

        $this->assertSame(0, Order::query()->count());
        $this->assertSame(0, PaymentAttempt::query()->count());
        $this->assertSame(0, PosSale::query()->count());
        $this->assertSame(20, (int) InventoryBalance::query()->where('product_variant_id', $this->simple->id)->value('on_hand'));
    }

    public function test_cash_sale_revalidates_totals_is_idempotent_and_moves_stock(): void
    {
        $cart = $this->openCart();
        $url = "/api/v1/staff/pos/carts/{$cart['id']}";
        $this->postJson($url.'/lines', ['product_variant_id' => $this->blackM->id, 'quantity' => 2])->assertOk();

        $this->postJson($url.'/checkout', ['payment_method' => 'cash', 'amount_tendered_minor' => Money::toMinor(1000)])
            ->assertStatus(422)->assertJsonPath('code', 'insufficient_tender');

        // Price changes after the cart was built: server re-prices and refuses the stale total.
        $this->blackM->update(['price_amount_minor' => Money::toMinor(2100)]);
        $this->postJson($url.'/checkout', [
            'payment_method' => 'cash', 'amount_tendered_minor' => Money::toMinor(5000),
            'idempotency_key' => 'f13-sale-1', 'expected_total_amount_minor' => Money::toMinor(4000),
        ])->assertStatus(409)->assertJsonPath('code', 'pos_total_changed');
        $this->assertSame(0, Order::query()->count());

        $fresh = $this->getJson($url)->assertOk()->json('data');
        $this->assertSame(Money::toMinor(4200), $fresh['total_amount_minor']);

        $payload = [
            'payment_method' => 'cash', 'amount_tendered_minor' => Money::toMinor(5000),
            'idempotency_key' => 'f13-sale-1', 'expected_total_amount_minor' => Money::toMinor(4200),
        ];
        $sale = $this->postJson($url.'/checkout', $payload)->assertCreated()
            ->assertJsonPath('data.change_amount_minor', Money::toMinor(800))->json('data');
        $again = $this->postJson($url.'/checkout', $payload)->assertCreated()->json('data');
        $this->assertSame($sale['id'], $again['id']);
        $this->assertSame(1, Order::query()->count());
        $this->assertSame(1, PaymentAttempt::query()->count());

        // Same key on a different cart must not return someone else's sale.
        $other = $this->openCart();
        $this->postJson("/api/v1/staff/pos/carts/{$other['id']}/lines", ['code' => 'F13-MUG', 'quantity' => 1])->assertOk();
        $this->postJson("/api/v1/staff/pos/carts/{$other['id']}/checkout", $payload)->assertStatus(409)
            ->assertJsonPath('code', 'idempotency_key_conflict');

        $balance = InventoryBalance::query()->where('product_variant_id', $this->blackM->id)->first();
        $this->assertSame(3, (int) $balance->on_hand);
        $this->assertSame(0, (int) $balance->reserved);
        $this->assertTrue(InventoryMovement::query()->where('product_variant_id', $this->blackM->id)->where('quantity_delta', '<', 0)->exists());

        $attempt = PaymentAttempt::query()->first();
        $this->assertSame('cash', $attempt->method_code);

        $receipt = $this->getJson("/api/v1/staff/pos/sales/{$sale['id']}/receipt")->assertOk()->json('data.payload');
        $this->assertSame('paid', $receipt['payment_status']);
        $this->assertSame('Walk-in customer', $receipt['customer_label']);
        $this->assertSame('F13-REG', $receipt['register_code']);
        $this->assertSame('Color: Black · Size: M', $receipt['lines'][0]['variant_label']);
        $this->assertSame(Order::query()->value('order_number'), $receipt['order_number']);
        $this->assertArrayHasKey('name', $receipt['store']);

        // Paid cart is locked.
        $this->postJson($url.'/lines', ['code' => 'F13-MUG', 'quantity' => 1])->assertStatus(422)->assertJsonPath('code', 'cart_closed');
    }

    public function test_hold_resume_and_void(): void
    {
        $cart = $this->openCart();
        $url = "/api/v1/staff/pos/carts/{$cart['id']}";
        $this->postJson($url.'/hold', ['label' => 'Empty'])->assertStatus(422)->assertJsonPath('code', 'cart_empty');

        $this->postJson($url.'/lines', ['code' => 'F13-MUG', 'quantity' => 2])->assertOk();
        $this->postJson($url.'/hold', ['label' => 'Blue shirt guy'])->assertOk()->assertJsonPath('data.status', 'held');
        $this->postJson($url.'/lines', ['code' => 'F13-MUG', 'quantity' => 1])->assertStatus(422)->assertJsonPath('code', 'cart_closed');

        $held = $this->getJson("/api/v1/staff/pos/registers/{$this->register['id']}/held-carts")->assertOk()->json('data');
        $this->assertSame(['Blue shirt guy'], array_column($held, 'hold_label'));

        // Holding does not reserve stock.
        $this->assertSame(0, (int) InventoryBalance::query()->where('product_variant_id', $this->simple->id)->value('reserved'));

        $this->simple->update(['price_amount_minor' => Money::toMinor(550)]);
        $resumed = $this->postJson($url.'/resume', ['pos_shift_id' => $this->shift['id']])->assertOk()->json('data');
        $this->assertSame('open', $resumed['status']);
        $this->assertNull($resumed['hold_label']);
        $this->assertSame(Money::toMinor(1100), $resumed['total_amount_minor']);
        $this->assertNotEmpty($resumed['warnings']);

        $this->deleteJson($url)->assertOk()->assertJsonPath('data.status', 'void');
        $this->postJson($url.'/checkout', ['payment_method' => 'cash'])->assertStatus(422);
        $this->assertTrue(AuditEvent::query()->where('action', 'pos.cart.voided')->exists());
    }

    public function test_returns_are_cumulative_prorated_and_ledgered(): void
    {
        Coupon::query()->create(['code' => 'POS10', 'status' => 'active', 'discount_type' => 'percent_off', 'discount_value' => 10, 'eligibility' => ['channels' => ['pos']]]);
        $cart = $this->openCart();
        $url = "/api/v1/staff/pos/carts/{$cart['id']}";
        $this->postJson($url.'/lines', ['code' => 'F13-MUG', 'quantity' => 3])->assertOk(); // 1500
        $this->postJson($url.'/coupon', ['code' => 'POS10'])->assertOk(); // total 1350
        $sale = $this->postJson($url.'/checkout', ['payment_method' => 'cash', 'amount_tendered_minor' => Money::toMinor(1350), 'idempotency_key' => 'f13-ret'])
            ->assertCreated()->json('data');

        $elig = $this->getJson("/api/v1/staff/pos/sales/{$sale['id']}/return-eligibility")->assertOk()->json('data');
        $this->assertSame(3, $elig['lines'][0]['returnable_quantity']);
        $this->assertSame(Money::toMinor(450), $elig['lines'][0]['unit_refund_amount_minor']);

        $returnUrl = "/api/v1/staff/pos/sales/{$sale['id']}/returns";
        $line = fn (int $q) => ['pos_shift_id' => $this->shift['id'], 'type' => 'return', 'reason' => 'Chipped', 'lines' => [['product_variant_id' => $this->simple->id, 'quantity' => $q]]];

        $support = User::factory()->staff(StaffRole::Support)->create();
        $this->actingAs($support)->postJson($returnUrl, $line(1))->assertForbidden();
        $this->actingAs($this->manager);

        $this->postJson($returnUrl, array_merge($line(1), ['reason' => '']))->assertStatus(422);

        $first = $this->postJson($returnUrl, $line(2))->assertCreated()->json('data');
        $this->assertSame(Money::toMinor(900), $first['refund_amount_minor']);
        $this->assertSame('partially_returned', PosSale::query()->find($sale['id'])->status);

        $this->postJson($returnUrl, $line(2))->assertStatus(422)->assertJsonPath('code', 'return_qty_exceeded');

        $second = $this->postJson($returnUrl, $line(1))->assertCreated()->json('data');
        $this->assertSame(Money::toMinor(450), $second['refund_amount_minor']);
        $saleRow = PosSale::query()->find($sale['id']);
        $this->assertSame('returned', $saleRow->status);
        $this->assertSame(Money::toMinor(1350), (int) $saleRow->refunded_amount_minor);

        $this->postJson($returnUrl, $line(1))->assertStatus(422)->assertJsonPath('code', 'sale_not_returnable');

        // Two returns => two distinct ledger rows; balance matches ledger.
        $returnMoves = InventoryMovement::query()->where('product_variant_id', $this->simple->id)->where('type', 'return')->get();
        $this->assertCount(2, $returnMoves);
        $this->assertSame(3, (int) $returnMoves->sum('quantity_delta'));
        $this->assertSame(20, (int) InventoryBalance::query()->where('product_variant_id', $this->simple->id)->value('on_hand'));

        $order = Order::query()->find($sale['order_id']);
        $this->assertSame('refunded', $order->payment_status->value);
        $this->assertSame('returned', $order->status->value);

        $closed = $this->postJson("/api/v1/staff/pos/shifts/{$this->shift['id']}/close", [
            'counted_cash_amount_minor' => Money::toMinor(1000),
        ])->assertOk()->json('data');
        $this->assertSame(Money::toMinor(1000), $closed['expected_cash_amount_minor']);
    }

    public function test_customers_and_support_rbac_on_pos_endpoints(): void
    {
        $customer = User::factory()->create();
        $this->actingAs($customer);
        $this->getJson("/api/v1/staff/pos/shifts/{$this->shift['id']}/products")->assertForbidden();
        $this->getJson('/api/v1/staff/pos/customers?q=ab')->assertForbidden();

        $support = User::factory()->staff(StaffRole::Support)->create();
        $this->actingAs($support);
        $this->getJson("/api/v1/staff/pos/shifts/{$this->shift['id']}/products")->assertOk();
        $this->postJson('/api/v1/staff/pos/registers', ['code' => 'X', 'name' => 'X'])->assertForbidden();
    }
}
