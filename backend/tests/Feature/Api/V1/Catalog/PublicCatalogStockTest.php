<?php

namespace Tests\Feature\Api\V1\Catalog;

use App\Enums\ProductStatus;
use App\Models\Attribute;
use App\Models\AttributeOption;
use App\Models\Brand;
use App\Models\InventoryBalance;
use App\Models\Product;
use App\Models\ProductAttributeValue;
use App\Models\ProductVariant;
use App\Models\Warehouse;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PublicCatalogStockTest extends TestCase
{
    use RefreshDatabase;

    private Warehouse $warehouse;

    protected function setUp(): void
    {
        parent::setUp();
        $this->warehouse = Warehouse::factory()->create();
    }

    /**
     * @param  list<array<string, int>>  $balances  one entry per variant; empty = no balance rows
     */
    private function stockedProduct(string $slug, array $balances, array $attributes = []): Product
    {
        $product = Product::factory()->create(array_merge([
            'slug' => $slug,
            'status' => ProductStatus::Published,
            'published_at' => now()->subHour(),
            'default_price_amount_minor' => 100000,
            'low_stock_threshold' => 5,
        ], $attributes));

        foreach ($balances ?: [null] as $index => $balance) {
            $variant = ProductVariant::factory()->create([
                'product_id' => $product->id,
                'price_amount_minor' => 100000,
                'is_default' => $index === 0,
                'name' => 'Variant '.$index,
            ]);
            if ($balance !== null) {
                InventoryBalance::factory()->create(array_merge([
                    'warehouse_id' => $this->warehouse->id,
                    'product_variant_id' => $variant->id,
                    'on_hand' => 0,
                ], $balance));
            }
        }

        return $product;
    }

    private function seedStockMix(): void
    {
        $this->stockedProduct('plenty', [['on_hand' => 40]]);
        $this->stockedProduct('few-left', [['on_hand' => 10, 'reserved' => 6]]);
        $this->stockedProduct('all-damaged', [['on_hand' => 8, 'damaged' => 8]]);
        $this->stockedProduct('no-balance-rows', []);
        $this->stockedProduct('split-variants', [['on_hand' => 0], ['on_hand' => 3], ['on_hand' => 4]]);
    }

    public function test_product_cards_expose_status_and_default_variant_without_quantities(): void
    {
        $this->seedStockMix();

        $cards = collect($this->getJson('/api/v1/catalog/products?per_page=12')->assertOk()->json('data'))
            ->keyBy('slug');

        $this->assertSame('in_stock', $cards['plenty']['availability']);
        $this->assertSame('low_stock', $cards['few-left']['availability']);
        $this->assertSame('out_of_stock', $cards['all-damaged']['availability']);
        $this->assertSame('out_of_stock', $cards['no-balance-rows']['availability']);
        // 0 + 3 + 4 = 7 across variants exceeds the threshold of 5.
        $this->assertSame('in_stock', $cards['split-variants']['availability']);

        $this->assertSame(3, $cards['split-variants']['variant_count']);
        $this->assertSame('Variant 0', $cards['split-variants']['default_variant']['name']);
        $this->assertSame('out_of_stock', $cards['split-variants']['default_variant']['availability']);

        $json = json_encode($cards->all());
        $this->assertStringNotContainsString('on_hand', $json);
        $this->assertStringNotContainsString('stock_available', $json);
    }

    public function test_availability_filter_and_facet_counts_agree(): void
    {
        $this->seedStockMix();

        $expected = ['in_stock' => 2, 'low_stock' => 1, 'out_of_stock' => 2];
        foreach ($expected as $status => $total) {
            $this->getJson("/api/v1/catalog/products?availability={$status}")
                ->assertOk()
                ->assertJsonPath('meta.total', $total);
        }
        $this->getJson('/api/v1/catalog/products?availability=in_stock,low_stock')
            ->assertJsonPath('meta.total', 3);
        $this->getJson('/api/v1/catalog/products?availability=bogus')
            ->assertJsonPath('meta.total', 0);

        $facets = collect($this->getJson('/api/v1/catalog/facets?availability=in_stock')->assertOk()->json('data.availability'))
            ->pluck('count', 'value')->all();
        $this->assertSame($expected, $facets);
    }

    public function test_product_detail_hides_variant_quantities_from_the_public(): void
    {
        $this->stockedProduct('detail-item', [['on_hand' => 2]]);

        $response = $this->getJson('/api/v1/catalog/products/detail-item')->assertOk();

        $response->assertJsonPath('data.availability', 'low_stock');
        $response->assertJsonPath('data.variants.0.availability', 'low_stock');
        $this->assertArrayNotHasKey('stock_available', $response->json('data.variants.0'));
    }

    public function test_facets_exclude_their_own_dimension_and_count_distinct_products(): void
    {
        $alpha = Brand::factory()->create(['slug' => 'alpha', 'is_active' => true]);
        $beta = Brand::factory()->create(['slug' => 'beta', 'is_active' => true]);
        $color = Attribute::query()->create(['code' => 'color', 'name' => 'Color', 'type' => 'enum', 'is_filterable' => true]);
        $black = AttributeOption::query()->create(['attribute_id' => $color->id, 'value' => 'black', 'label' => 'Black']);

        $a1 = $this->stockedProduct('a1', [['on_hand' => 9], ['on_hand' => 9]], ['brand_id' => $alpha->id]);
        $this->stockedProduct('a2', [['on_hand' => 9]], ['brand_id' => $alpha->id]);
        $this->stockedProduct('b1', [['on_hand' => 9]], ['brand_id' => $beta->id]);

        foreach ($a1->variants as $variant) {
            ProductAttributeValue::query()->create([
                'product_id' => $a1->id,
                'product_variant_id' => $variant->id,
                'attribute_id' => $color->id,
                'attribute_option_id' => $black->id,
            ]);
        }

        $data = $this->getJson('/api/v1/catalog/facets?brand=alpha')->assertOk()->json('data');

        $brands = collect($data['brands'])->pluck('count', 'slug')->sortKeys()->all();
        $this->assertSame(['alpha' => 2, 'beta' => 1], $brands);
        $this->assertSame(1, collect($data['attributes'])->firstWhere('code', 'color')['options'][0]['count']);

        $this->getJson('/api/v1/catalog/products?attribute[color][]=black')->assertJsonPath('meta.total', 1);
    }

    public function test_brand_directory_counts_only_publicly_listed_products(): void
    {
        $brand = Brand::factory()->create(['slug' => 'counted', 'is_active' => true, 'logo_path' => 'brands/counted.png']);
        $this->stockedProduct('live-one', [['on_hand' => 1]], ['brand_id' => $brand->id]);
        $this->stockedProduct('live-two', [['on_hand' => 1]], ['brand_id' => $brand->id]);
        $this->stockedProduct('draft-one', [['on_hand' => 1]], ['brand_id' => $brand->id, 'status' => ProductStatus::Draft]);

        $this->getJson('/api/v1/catalog/brands')
            ->assertOk()
            ->assertJsonPath('data.0.products_count', 2);

        $show = $this->getJson('/api/v1/catalog/brands/counted')->assertOk();
        $show->assertJsonPath('data.products_count', 2);
        $this->assertStringEndsWith('/storage/brands/counted.png', $show->json('data.logo_url'));
    }
}
