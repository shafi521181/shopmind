<?php

namespace Tests\Feature\Api\V1\B2b;

use App\Models\Company;
use App\Models\CompanyContact;
use App\Models\CorporateContract;
use App\Models\CorporatePriceList;
use App\Models\CorporatePriceListItem;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\User;
use App\Support\Money;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class B2bSf1StorefrontPricingTest extends TestCase
{
    use RefreshDatabase;

    /**
     * @return array{buyer: User, retail: User, company: Company, variant: ProductVariant, product: Product}
     */
    private function seedB2bCatalog(): array
    {
        $buyer = User::factory()->create();
        $retail = User::factory()->create();

        $product = Product::factory()->create([
            'status' => 'published',
            'published_at' => now()->subHour(),
            'slug' => 'b2b-widget',
        ]);
        $variant = ProductVariant::factory()->create([
            'product_id' => $product->id,
            'sku' => 'B2B-WIDGET-1',
            'price_amount_minor' => Money::toMinor(1000),
            'status' => 'active',
            'is_default' => true,
        ]);

        $list = CorporatePriceList::query()->create([
            'code' => 'CORP-SF1',
            'name' => 'Corporate SF1',
            'currency_code' => 'BDT',
            'is_active' => true,
        ]);
        CorporatePriceListItem::query()->create([
            'corporate_price_list_id' => $list->id,
            'product_variant_id' => $variant->id,
            'unit_price_amount_minor' => Money::toMinor(800),
            'min_quantity' => 1,
        ]);
        CorporatePriceListItem::query()->create([
            'corporate_price_list_id' => $list->id,
            'product_variant_id' => $variant->id,
            'unit_price_amount_minor' => Money::toMinor(700),
            'min_quantity' => 10,
        ]);

        $company = Company::query()->create([
            'name' => 'Acme SF1',
            'slug' => 'acme-sf1',
            'status' => 'active',
            'billing_email' => 'ap@acme-sf1.test',
            'default_price_list_id' => $list->id,
            'currency_code' => 'BDT',
        ]);
        CompanyContact::query()->create([
            'company_id' => $company->id,
            'user_id' => $buyer->id,
            'name' => 'Buyer',
            'email' => $buyer->email,
            'is_primary' => true,
        ]);
        CorporateContract::query()->create([
            'contract_number' => 'CTR-SF1-1',
            'company_id' => $company->id,
            'corporate_price_list_id' => $list->id,
            'status' => 'active',
            'starts_at' => now()->subDay(),
        ]);

        return compact('buyer', 'retail', 'company', 'variant', 'product');
    }

    public function test_eligible_buyer_sees_b2b_price_retail_does_not(): void
    {
        ['buyer' => $buyer, 'retail' => $retail, 'variant' => $variant, 'product' => $product] = $this->seedB2bCatalog();

        $this->actingAs($buyer);
        $this->getJson('/api/v1/me/b2b/status')
            ->assertOk()
            ->assertJsonPath('data.eligible', true);

        $detail = $this->getJson('/api/v1/catalog/products/'.$product->slug)
            ->assertOk()
            ->json('data');
        $b2b = collect($detail['variants'])->firstWhere('id', $variant->id)['b2b_pricing'] ?? null;
        $this->assertNotNull($b2b);
        $this->assertSame(Money::toMinor(800), $b2b['unit_price_amount_minor']);

        $this->postJson('/api/v1/me/b2b/pricing/quote', [
            'product_variant_id' => $variant->id,
            'quantity' => 10,
        ])->assertOk()
            ->assertJsonPath('data.unit_price_amount_minor', Money::toMinor(700))
            ->assertJsonPath('data.pricing_source', 'contract');

        $this->actingAs($retail);
        $this->getJson('/api/v1/me/b2b/status')
            ->assertOk()
            ->assertJsonPath('data.eligible', false);

        $retailDetail = $this->getJson('/api/v1/catalog/products/'.$product->slug)
            ->assertOk()
            ->json('data');
        $retailB2b = collect($retailDetail['variants'])->firstWhere('id', $variant->id)['b2b_pricing'] ?? null;
        $this->assertNull($retailB2b);

        $this->postJson('/api/v1/me/b2b/pricing/quote', [
            'product_variant_id' => $variant->id,
            'quantity' => 10,
        ])->assertOk()
            ->assertJsonPath('data.unit_price_amount_minor', Money::toMinor(1000))
            ->assertJsonPath('data.pricing_source', 'catalog');
    }

    public function test_cart_recalculates_b2b_unit_prices_by_quantity(): void
    {
        ['buyer' => $buyer, 'retail' => $retail, 'variant' => $variant] = $this->seedB2bCatalog();

        $this->actingAs($buyer);
        $add = $this->postJson('/api/v1/cart/items', [
            'product_variant_id' => $variant->id,
            'quantity' => 2,
        ])->assertOk();
        $token = $add->headers->get('X-Cart-Token');
        $line = collect($add->json('data.items'))->firstWhere('product_variant_id', $variant->id);
        $this->assertSame(Money::toMinor(800), (int) ($line['unit_price_amount_minor'] ?? 0));

        $updated = $this->withHeader('X-Cart-Token', $token)
            ->patchJson('/api/v1/cart/items/'.$line['id'], ['quantity' => 10])
            ->assertOk()
            ->json('data');
        $tierLine = collect($updated['items'])->firstWhere('product_variant_id', $variant->id);
        $this->assertSame(Money::toMinor(700), (int) ($tierLine['unit_price_amount_minor'] ?? 0));
        $this->assertSame(Money::toMinor(7000), (int) ($updated['totals']['subtotal_amount_minor'] ?? 0));

        $this->actingAs($retail);
        $retailAdd = $this->postJson('/api/v1/cart/items', [
            'product_variant_id' => $variant->id,
            'quantity' => 10,
        ])->assertOk()->json('data');
        $retailLine = collect($retailAdd['items'])->firstWhere('product_variant_id', $variant->id);
        $this->assertSame(Money::toMinor(1000), (int) ($retailLine['unit_price_amount_minor'] ?? 0));
    }

    public function test_inactive_company_cannot_access_corporate_pricing(): void
    {
        ['buyer' => $buyer, 'company' => $company, 'variant' => $variant] = $this->seedB2bCatalog();
        $company->status = 'suspended';
        $company->save();

        $this->actingAs($buyer);
        $this->getJson('/api/v1/me/b2b/status')->assertOk()->assertJsonPath('data.eligible', false);
        $this->postJson('/api/v1/me/b2b/pricing/quote', [
            'product_variant_id' => $variant->id,
            'quantity' => 1,
        ])->assertOk()->assertJsonPath('data.pricing_source', 'catalog');
    }
}
