<?php

namespace Tests\Feature\Api\V1\Integration;

use App\Enums\PaymentStatus;
use App\Enums\StaffRole;
use App\Models\Brand;
use App\Models\Category;
use App\Models\InventoryBalance;
use App\Models\Order;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\User;
use App\Models\Warehouse;
use App\Support\Money;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Phase 28 cross-flow smoke covering required E2E paths.
 * Live gateway settlement / courier labels remain blocked without credentials.
 */
class Phase28IntegrationFlowsTest extends TestCase
{
    use RefreshDatabase;

    /**
     * @return array{warehouse: Warehouse, product: Product, variant: ProductVariant}
     */
    private function seedPublishedSku(int $onHand = 10): array
    {
        $warehouse = Warehouse::factory()->create([
            'code' => 'WH-P28-'.uniqid(),
            'is_default' => true,
            'status' => 'active',
        ]);
        $product = Product::factory()->create([
            'name' => 'Phase28 Laptop',
            'slug' => 'phase28-laptop-'.uniqid(),
            'status' => 'published',
            'published_at' => now()->subHour(),
        ]);
        $variant = ProductVariant::factory()->create([
            'product_id' => $product->id,
            'sku' => 'SKU-P28-'.uniqid(),
            'price_amount_minor' => Money::toMinor(1500),
            'status' => 'active',
            'is_default' => true,
        ]);
        InventoryBalance::factory()->create([
            'warehouse_id' => $warehouse->id,
            'product_variant_id' => $variant->id,
            'on_hand' => $onHand,
            'reserved' => 0,
        ]);

        return compact('warehouse', 'product', 'variant');
    }

    public function test_browse_cart_guest_checkout_payment_pending(): void
    {
        ['product' => $product, 'variant' => $variant] = $this->seedPublishedSku();

        $this->getJson('/api/v1/catalog/products')->assertOk()
            ->assertJsonFragment(['name' => $product->name, 'slug' => $product->slug]);

        $cart = $this->postJson('/api/v1/cart/items', [
            'product_variant_id' => $variant->id,
            'quantity' => 1,
        ])->assertOk();
        $token = $cart->headers->get('X-Cart-Token');
        $this->assertNotEmpty($token);
        $cart->assertJsonPath('data.totals.total_amount_minor', Money::toMinor(1500));

        $session = $this->withHeader('X-Cart-Token', $token)->postJson('/api/v1/checkout/sessions', [
            'email' => 'guest-p28@example.com',
            'shipping_method_code' => 'standard',
            'payment_method_code' => 'cod',
            'idempotency_key' => 'p28-guest-'.uniqid(),
            'shipping_address' => [
                'name' => 'Guest Buyer',
                'phone' => '01700000028',
                'line1' => '28 Integration Rd',
                'district' => 'Dhaka',
                'division' => 'Dhaka',
            ],
        ])->assertCreated();

        $placed = $this->postJson(
            '/api/v1/checkout/sessions/'.$session->json('data.checkout_token').'/submit'
        )->assertCreated();

        $orderNumber = $placed->json('data.order_number');
        $this->assertNotEmpty($orderNumber);
        $this->assertSame('pending', $placed->json('data.payment_status'));

        $order = Order::query()->where('order_number', $orderNumber)->firstOrFail();
        $this->assertSame('cod', $order->payment_method_code);
        $this->assertSame(PaymentStatus::Pending, $order->payment_status);
    }

    public function test_authenticated_customer_checkout_and_order_show(): void
    {
        ['variant' => $variant] = $this->seedPublishedSku();
        $customer = User::factory()->create(['password' => 'Password1']);

        $this->actingAs($customer);
        $cart = $this->postJson('/api/v1/cart/items', [
            'product_variant_id' => $variant->id,
            'quantity' => 1,
        ])->assertOk();
        $token = $cart->headers->get('X-Cart-Token');

        $session = $this->withHeader('X-Cart-Token', $token)->postJson('/api/v1/checkout/sessions', [
            'email' => $customer->email,
            'shipping_method_code' => 'standard',
            'payment_method_code' => 'cod',
            'idempotency_key' => 'p28-auth-'.uniqid(),
            'shipping_address' => [
                'name' => 'Auth Buyer',
                'phone' => '01700000029',
                'line1' => '29 Auth Rd',
                'district' => 'Dhaka',
                'division' => 'Dhaka',
            ],
        ])->assertCreated();

        $orderNumber = $this->postJson(
            '/api/v1/checkout/sessions/'.$session->json('data.checkout_token').'/submit'
        )->assertCreated()->json('data.order_number');

        $order = Order::query()->where('order_number', $orderNumber)->firstOrFail();
        $this->assertSame($customer->id, $order->user_id);

        $this->getJson('/api/v1/customer/orders/'.$orderNumber)
            ->assertOk()
            ->assertJsonPath('data.order_number', $orderNumber);
    }

    public function test_admin_publish_and_inventory_adjustment(): void
    {
        $manager = User::factory()->staff(StaffRole::Manager)->create();
        $this->actingAs($manager);

        $warehouse = Warehouse::factory()->create([
            'code' => 'WH-P28-ADM',
            'is_default' => true,
            'status' => 'active',
        ]);
        $brand = Brand::factory()->create();
        $category = Category::factory()->create();
        $sku = 'SKU-P28-ADM-'.uniqid();

        $created = $this->postJson('/api/v1/staff/catalog/products', [
            'name' => 'P28 Draft Phone',
            'brand_id' => $brand->id,
            'category_id' => $category->id,
            'summary' => 'Phase 28 publish smoke',
            'variants' => [
                [
                    'sku' => $sku,
                    'name' => 'Default',
                    'price_amount_minor' => Money::toMinor(2000),
                    'is_default' => true,
                ],
            ],
        ])->assertCreated()->json('data');

        $this->postJson('/api/v1/staff/catalog/products/'.$created['id'].'/status', [
            'status' => 'published',
        ])->assertOk()->assertJsonPath('data.status', 'published');

        $this->getJson('/api/v1/catalog/products/'.$created['slug'])
            ->assertOk()
            ->assertJsonPath('data.name', 'P28 Draft Phone');

        $variantId = $created['variants'][0]['id'];

        $this->postJson('/api/v1/staff/inventory/adjustments', [
            'warehouse_id' => $warehouse->id,
            'product_variant_id' => $variantId,
            'quantity_delta' => 5,
            'reason_code' => 'cycle_count',
            'idempotency_key' => 'p28-adj-'.uniqid(),
        ])->assertCreated();

        $balance = InventoryBalance::query()
            ->where('warehouse_id', $warehouse->id)
            ->where('product_variant_id', $variantId)
            ->first();
        $this->assertNotNull($balance);
        $this->assertSame(5, (int) $balance->on_hand);
    }

    public function test_ai_assisted_discovery_and_support_ticket(): void
    {
        $this->seedPublishedSku();

        $session = $this->postJson('/api/v1/ai/sessions', ['locale' => 'en'])
            ->assertCreated()
            ->json('data');

        $chat = $this->postJson('/api/v1/ai/sessions/'.$session['session_token'].'/chat', [
            'message' => 'Find laptop under 5000 taka',
        ])->assertOk();

        $this->assertTrue($chat->json('data.actions_forbidden.place_order'));
        $this->assertFalse($chat->json('data.confidence_calibrated'));

        $customer = User::factory()->create();
        $this->actingAs($customer);
        $ticket = $this->postJson('/api/v1/tickets', [
            'email' => $customer->email,
            'subject' => 'Phase 28 help',
            'body' => 'Need help with an order',
            'channel' => 'web',
        ])->assertCreated()->json('data');

        $this->assertNotEmpty($ticket['id']);

        $support = User::factory()->staff(StaffRole::Support)->create();
        $this->actingAs($support);
        $this->getJson('/api/v1/staff/tickets')->assertOk();
    }

    public function test_b2b_rfq_staff_workflow_create(): void
    {
        ['variant' => $variant] = $this->seedPublishedSku(50);
        $manager = User::factory()->staff(StaffRole::Manager)->create();
        $this->actingAs($manager);

        $list = $this->postJson('/api/v1/staff/b2b/price-lists', [
            'code' => 'P28-LIST',
            'name' => 'Phase 28 List',
        ])->assertCreated()->json('data');

        $this->postJson("/api/v1/staff/b2b/price-lists/{$list['id']}/items", [
            'product_variant_id' => $variant->id,
            'unit_price_amount_minor' => Money::toMinor(1200),
            'min_quantity' => 1,
        ])->assertCreated();

        $company = $this->postJson('/api/v1/staff/b2b/companies', [
            'name' => 'P28 Corp',
            'billing_email' => 'ap@p28.test',
            'credit_limit_amount_minor' => Money::toMinor(50000),
            'default_price_list_id' => $list['id'],
        ])->assertCreated()->json('data');

        $rfq = $this->postJson('/api/v1/staff/b2b/rfqs', [
            'company_id' => $company['id'],
            'buyer_po_reference' => 'PO-P28-1',
            'lines' => [
                [
                    'product_variant_id' => $variant->id,
                    'quantity' => 2,
                ],
            ],
        ])->assertCreated()->json('data');

        $this->assertNotEmpty($rfq['id']);
        $this->getJson('/api/v1/staff/b2b/rfqs/'.$rfq['id'])->assertOk();
    }

    public function test_checkout_rejects_inventory_conflict(): void
    {
        ['variant' => $variant] = $this->seedPublishedSku(1);

        $cart = $this->postJson('/api/v1/cart/items', [
            'product_variant_id' => $variant->id,
            'quantity' => 3,
        ])->assertOk();
        $token = $cart->headers->get('X-Cart-Token');

        $this->withHeader('X-Cart-Token', $token)->postJson('/api/v1/checkout/sessions', [
            'email' => 'conflict-p28@example.com',
            'shipping_method_code' => 'standard',
            'payment_method_code' => 'cod',
            'shipping_address' => [
                'name' => 'Conflict Buyer',
                'phone' => '01700000031',
                'line1' => '31 Conflict Rd',
                'district' => 'Dhaka',
                'division' => 'Dhaka',
            ],
        ])->assertStatus(422)->assertJsonPath('code', 'insufficient_stock');
    }
}
