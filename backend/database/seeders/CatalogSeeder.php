<?php

namespace Database\Seeders;

use App\Models\Brand;
use App\Models\Category;
use App\Models\InventoryBalance;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\Warehouse;
use App\Models\WarehouseBin;
use App\Support\Money;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class CatalogSeeder extends Seeder
{
    public function run(): void
    {
        $warehouse = Warehouse::query()->updateOrCreate(
            ['code' => 'DHK-MAIN'],
            [
                'name' => 'Dhaka Main DC (demo)',
                'status' => 'active',
                'division' => 'Dhaka',
                'district' => 'Dhaka',
                'is_default' => true,
            ],
        );

        WarehouseBin::query()->updateOrCreate(
            ['warehouse_id' => $warehouse->id, 'code' => 'A-01'],
            ['name' => 'Aisle A Bin 01', 'status' => 'active'],
        );

        $categories = [
            ['name' => 'Fashion & Fine Silks', 'slug' => 'fashion-silks'],
            ['name' => 'Minimalist Audio & Tech', 'slug' => 'audio-tech'],
            ['name' => 'Electronics', 'slug' => 'electronics'],
            ['name' => 'Home & Artisanal Living', 'slug' => 'home-living'],
        ];

        foreach ($categories as $i => $row) {
            Category::query()->updateOrCreate(
                ['slug' => $row['slug']],
                [
                    'name' => $row['name'],
                    'description' => 'Fictional category for development.',
                    'sort_order' => $i + 1,
                    'is_active' => true,
                ],
            );
        }

        $brands = [
            ['name' => 'Fixture Studio', 'slug' => 'fixture-studio'],
            ['name' => 'Fixture Audio', 'slug' => 'fixture-audio'],
            ['name' => 'Fixture Home', 'slug' => 'fixture-home'],
        ];

        foreach ($brands as $row) {
            Brand::query()->updateOrCreate(
                ['slug' => $row['slug']],
                [
                    'name' => $row['name'],
                    'description' => 'Fictional brand — not a real manufacturer.',
                    'is_active' => true,
                ],
            );
        }

        $samples = [
            [
                'name' => 'Heritage Jamdani Stole',
                'slug' => 'heritage-jamdani-stole',
                'brand' => 'fixture-studio',
                'category' => 'fashion-silks',
                'price' => 12500,
                'sku' => 'SKU-JAM-STOLE-01',
            ],
            [
                'name' => 'Lumina Acoustic Wireless',
                'slug' => 'lumina-acoustic-wireless',
                'brand' => 'fixture-audio',
                'category' => 'audio-tech',
                'price' => 28900,
                'sku' => 'SKU-LUM-AUD-01',
            ],
            [
                'name' => 'Stoneware Pour-Over & Carafe',
                'slug' => 'stoneware-pour-over',
                'brand' => 'fixture-home',
                'category' => 'home-living',
                'price' => 6400,
                'sku' => 'SKU-STN-POUR-01',
            ],
        ];

        foreach ($samples as $sample) {
            $brand = Brand::query()->where('slug', $sample['brand'])->firstOrFail();
            $category = Category::query()->where('slug', $sample['category'])->firstOrFail();
            $minor = Money::toMinor($sample['price']);

            $product = Product::query()->updateOrCreate(
                ['slug' => $sample['slug']],
                [
                    'brand_id' => $brand->id,
                    'category_id' => $category->id,
                    'name' => $sample['name'],
                    'status' => 'published',
                    'summary' => 'Synthetic catalog item for ShopMind local demos.',
                    'description' => 'Not a real listing. Prices and stock are fictional fixtures.',
                    'currency_code' => 'BDT',
                    'default_price_amount_minor' => $minor,
                    'is_featured' => true,
                    'published_at' => now(),
                ],
            );

            $variant = ProductVariant::query()->updateOrCreate(
                ['sku' => $sample['sku']],
                [
                    'product_id' => $product->id,
                    'name' => 'Default',
                    'status' => 'active',
                    'currency_code' => 'BDT',
                    'price_amount_minor' => $minor,
                    'is_default' => true,
                ],
            );

            InventoryBalance::query()->updateOrCreate(
                [
                    'warehouse_id' => $warehouse->id,
                    'warehouse_bin_id' => null,
                    'product_variant_id' => $variant->id,
                ],
                [
                    'on_hand' => 25,
                    'reserved' => 0,
                    'incoming' => 0,
                ],
            );
        }

        // Extra random products for listing pagination demos
        Product::factory()
            ->count(5)
            ->has(ProductVariant::factory()->state(fn () => [
                'sku' => 'SKU-RND-'.Str::upper(Str::random(8)),
            ]), 'variants')
            ->create([
                'brand_id' => Brand::query()->inRandomOrder()->value('id'),
                'category_id' => Category::query()->inRandomOrder()->value('id'),
            ]);
    }
}
