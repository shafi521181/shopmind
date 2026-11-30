<?php

namespace Database\Seeders;

use App\Models\Brand;
use App\Models\Category;
use App\Models\InventoryBalance;
use App\Models\Product;
use App\Models\ProductMedia;
use App\Models\ProductVariant;
use App\Models\Warehouse;
use App\Models\WarehouseBin;
use App\Support\Money;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/**
 * Local demo catalog: categories, brands, 20+ published products with images.
 * Idempotent via slug keys. Does not delete existing merchant rows.
 */
class DemoCatalogRichSeeder extends Seeder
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
            ['name' => 'Fashion & Silks', 'slug' => 'fashion-silks', 'description' => 'Sarees, kurtas, and festive wear.'],
            ['name' => 'Men\'s Shirts', 'slug' => 'mens-shirts', 'description' => 'Casual and formal shirts.'],
            ['name' => 'Audio & Tech', 'slug' => 'audio-tech', 'description' => 'Headphones and gadgets.'],
            ['name' => 'Home & Living', 'slug' => 'home-living', 'description' => 'Home décor and kitchen.'],
            ['name' => 'Beauty & Care', 'slug' => 'beauty-care', 'description' => 'Skincare and personal care.'],
            ['name' => 'Kids & Baby', 'slug' => 'kids-baby', 'description' => 'Kids apparel and essentials.'],
        ];

        foreach ($categories as $i => $row) {
            Category::query()->updateOrCreate(
                ['slug' => $row['slug']],
                [
                    'name' => $row['name'],
                    'description' => $row['description'],
                    'sort_order' => $i + 1,
                    'is_active' => true,
                ],
            );
        }

        $brands = [
            ['name' => 'Aarong Atelier', 'slug' => 'aarong-atelier'],
            ['name' => 'Yellow Thread', 'slug' => 'yellow-thread'],
            ['name' => 'Sailor Craft', 'slug' => 'sailor-craft'],
            ['name' => 'Anjan Audio', 'slug' => 'anjan-audio'],
            ['name' => 'Clay & Loom', 'slug' => 'clay-and-loom'],
            ['name' => 'Bloom Care', 'slug' => 'bloom-care'],
        ];

        foreach ($brands as $row) {
            Brand::query()->updateOrCreate(
                ['slug' => $row['slug']],
                [
                    'name' => $row['name'],
                    'description' => $row['name'].' — local demo brand for ShopMind catalog.',
                    'is_active' => true,
                ],
            );
        }

        $palette = [
            [214, 64, 69],
            [56, 102, 65],
            [39, 76, 119],
            [191, 135, 60],
            [98, 71, 170],
            [20, 130, 140],
            [160, 80, 40],
            [70, 70, 90],
        ];

        $products = [
            ['name' => 'Nakshi Kantha Stole', 'slug' => 'demo-nakshi-kantha-stole', 'brand' => 'aarong-atelier', 'category' => 'fashion-silks', 'price' => 3200, 'compare' => 3800, 'color' => 'Red', 'sku' => 'DEMO-NK-STOLE'],
            ['name' => 'Jamdani Cotton Saree', 'slug' => 'demo-jamdani-cotton-saree', 'brand' => 'aarong-atelier', 'category' => 'fashion-silks', 'price' => 8500, 'compare' => 9800, 'color' => 'Ivory', 'sku' => 'DEMO-JAM-SAREE'],
            ['name' => 'Festive Silk Kurta', 'slug' => 'demo-festive-silk-kurta', 'brand' => 'yellow-thread', 'category' => 'fashion-silks', 'price' => 4500, 'compare' => null, 'color' => 'Maroon', 'sku' => 'DEMO-SILK-KURTA'],
            ['name' => 'Block Print Dupatta', 'slug' => 'demo-block-print-dupatta', 'brand' => 'yellow-thread', 'category' => 'fashion-silks', 'price' => 1800, 'compare' => 2200, 'color' => 'Indigo', 'sku' => 'DEMO-BLK-DUP'],
            ['name' => 'Oxford Formal Shirt', 'slug' => 'demo-oxford-formal-shirt', 'brand' => 'sailor-craft', 'category' => 'mens-shirts', 'price' => 2490, 'compare' => 2990, 'color' => 'White', 'sku' => 'DEMO-OXF-WHT', 'sizes' => ['S', 'M', 'L']],
            ['name' => 'Linen Casual Shirt', 'slug' => 'demo-linen-casual-shirt', 'brand' => 'sailor-craft', 'category' => 'mens-shirts', 'price' => 2790, 'compare' => null, 'color' => 'Sky', 'sku' => 'DEMO-LIN-SKY', 'sizes' => ['M', 'L', 'XL']],
            ['name' => 'Checked Office Shirt', 'slug' => 'demo-checked-office-shirt', 'brand' => 'sailor-craft', 'category' => 'mens-shirts', 'price' => 2190, 'compare' => 2590, 'color' => 'Blue', 'sku' => 'DEMO-CHK-BLU', 'sizes' => ['S', 'M']],
            ['name' => 'Slim Fit Poplin Shirt', 'slug' => 'demo-slim-poplin-shirt', 'brand' => 'yellow-thread', 'category' => 'mens-shirts', 'price' => 1990, 'compare' => null, 'color' => 'Black', 'sku' => 'DEMO-POP-BLK', 'sizes' => ['M', 'L']],
            ['name' => 'Studio Wireless Earbuds', 'slug' => 'demo-studio-wireless-earbuds', 'brand' => 'anjan-audio', 'category' => 'audio-tech', 'price' => 4500, 'compare' => 5200, 'color' => 'Graphite', 'sku' => 'DEMO-EAR-01'],
            ['name' => 'Commute Over-Ear Headphones', 'slug' => 'demo-commute-over-ear', 'brand' => 'anjan-audio', 'category' => 'audio-tech', 'price' => 8900, 'compare' => 10500, 'color' => 'Black', 'sku' => 'DEMO-HEAD-01'],
            ['name' => 'Compact Bluetooth Speaker', 'slug' => 'demo-compact-bt-speaker', 'brand' => 'anjan-audio', 'category' => 'audio-tech', 'price' => 3200, 'compare' => null, 'color' => 'Teal', 'sku' => 'DEMO-SPK-01'],
            ['name' => 'USB-C Desk Charger Hub', 'slug' => 'demo-usbc-desk-hub', 'brand' => 'anjan-audio', 'category' => 'audio-tech', 'price' => 2100, 'compare' => 2500, 'color' => 'Silver', 'sku' => 'DEMO-HUB-01'],
            ['name' => 'Handloom Table Runner', 'slug' => 'demo-handloom-table-runner', 'brand' => 'clay-and-loom', 'category' => 'home-living', 'price' => 1600, 'compare' => null, 'color' => 'Mustard', 'sku' => 'DEMO-RUN-01'],
            ['name' => 'Stoneware Tea Set', 'slug' => 'demo-stoneware-tea-set', 'brand' => 'clay-and-loom', 'category' => 'home-living', 'price' => 4200, 'compare' => 4800, 'color' => 'Clay', 'sku' => 'DEMO-TEA-01'],
            ['name' => 'Cane Storage Basket', 'slug' => 'demo-cane-storage-basket', 'brand' => 'clay-and-loom', 'category' => 'home-living', 'price' => 1450, 'compare' => null, 'color' => 'Natural', 'sku' => 'DEMO-BSK-01'],
            ['name' => 'Cotton Bedsheet Twin', 'slug' => 'demo-cotton-bedsheet-twin', 'brand' => 'aarong-atelier', 'category' => 'home-living', 'price' => 2800, 'compare' => 3200, 'color' => 'White', 'sku' => 'DEMO-BED-01'],
            ['name' => 'Aloe Face Moisturizer', 'slug' => 'demo-aloe-face-moisturizer', 'brand' => 'bloom-care', 'category' => 'beauty-care', 'price' => 890, 'compare' => 1100, 'color' => 'Clear', 'sku' => 'DEMO-MOI-01'],
            ['name' => 'Rose Water Toner', 'slug' => 'demo-rose-water-toner', 'brand' => 'bloom-care', 'category' => 'beauty-care', 'price' => 650, 'compare' => null, 'color' => 'Rose', 'sku' => 'DEMO-TON-01'],
            ['name' => 'Kids Soft Cotton Tee', 'slug' => 'demo-kids-soft-cotton-tee', 'brand' => 'yellow-thread', 'category' => 'kids-baby', 'price' => 990, 'compare' => 1200, 'color' => 'Yellow', 'sku' => 'DEMO-KID-TEE', 'sizes' => ['2Y', '4Y', '6Y']],
            ['name' => 'Toddler Everyday Shorts', 'slug' => 'demo-toddler-everyday-shorts', 'brand' => 'sailor-craft', 'category' => 'kids-baby', 'price' => 850, 'compare' => null, 'color' => 'Navy', 'sku' => 'DEMO-KID-SHT', 'sizes' => ['2Y', '4Y']],
            ['name' => 'Baby Soft Blanket', 'slug' => 'demo-baby-soft-blanket', 'brand' => 'bloom-care', 'category' => 'kids-baby', 'price' => 1750, 'compare' => 2100, 'color' => 'Cream', 'sku' => 'DEMO-BABY-BL'],
            ['name' => 'Panjabi Embroidered Set', 'slug' => 'demo-panjabi-embroidered-set', 'brand' => 'aarong-atelier', 'category' => 'fashion-silks', 'price' => 5600, 'compare' => 6200, 'color' => 'White', 'sku' => 'DEMO-PAN-01', 'sizes' => ['M', 'L', 'XL']],
        ];

        $created = 0;
        foreach ($products as $index => $sample) {
            $brand = Brand::query()->where('slug', $sample['brand'])->firstOrFail();
            $category = Category::query()->where('slug', $sample['category'])->firstOrFail();
            $minor = Money::toMinor($sample['price']);
            $compareMinor = isset($sample['compare']) && $sample['compare'] !== null
                ? Money::toMinor($sample['compare'])
                : null;

            $product = Product::query()->updateOrCreate(
                ['slug' => $sample['slug']],
                [
                    'brand_id' => $brand->id,
                    'category_id' => $category->id,
                    'name' => $sample['name'],
                    'status' => 'published',
                    'summary' => $sample['name'].' — demo catalog item for local shopping.',
                    'description' => 'Local demo product for ShopMind development. Prices and stock are synthetic seed data.',
                    'currency_code' => 'BDT',
                    'default_price_amount_minor' => $minor,
                    'is_featured' => $index < 6,
                    'search_visibility' => true,
                    'ai_recommendation_eligible' => true,
                    'published_at' => now()->subMinutes(30 - ($index % 20)),
                    'tags' => ['demo', $sample['category']],
                ],
            );

            $sizes = $sample['sizes'] ?? ['Default'];
            foreach ($sizes as $sizeIndex => $size) {
                $sku = count($sizes) === 1
                    ? $sample['sku']
                    : $sample['sku'].'-'.Str::upper(Str::slug($size, ''));
                $variantName = count($sizes) === 1
                    ? ($sample['color'].' / Default')
                    : ($sample['color'].' / '.$size);

                $variant = ProductVariant::query()->updateOrCreate(
                    ['sku' => $sku],
                    [
                        'product_id' => $product->id,
                        'name' => $variantName,
                        'status' => 'active',
                        'currency_code' => 'BDT',
                        'price_amount_minor' => $minor,
                        'compare_at_amount_minor' => $compareMinor,
                        'is_default' => $sizeIndex === 0,
                    ],
                );

                InventoryBalance::query()->updateOrCreate(
                    [
                        'warehouse_id' => $warehouse->id,
                        'warehouse_bin_id' => null,
                        'product_variant_id' => $variant->id,
                    ],
                    [
                        'on_hand' => 12 + ($index % 8),
                        'reserved' => 0,
                        'incoming' => 0,
                    ],
                );
            }

            $rgb = $palette[$index % count($palette)];
            $this->ensurePrimaryImage($product, $rgb, $sample['name']);
            $created++;
        }

        $this->command?->info("DemoCatalogRichSeeder: upserted {$created} products with categories, brands, stock, and images.");
    }

    /**
     * @param  array{0:int,1:int,2:int}  $rgb
     */
    private function ensurePrimaryImage(Product $product, array $rgb, string $alt): void
    {
        $existing = $product->media()->where('is_primary', true)->first();
        if ($existing && Storage::disk('public')->exists((string) $existing->path)) {
            return;
        }

        $dir = 'catalog/products/'.$product->id;
        $filename = 'primary-'.Str::slug($product->slug).'.png';
        $path = $dir.'/'.$filename;
        $png = $this->makePng(640, 640, $rgb[0], $rgb[1], $rgb[2]);
        Storage::disk('public')->put($path, $png);

        $product->media()->update(['is_primary' => false]);
        if ($existing) {
            $existing->update([
                'path' => $path,
                'mime' => 'image/png',
                'size_bytes' => strlen($png),
                'width' => 640,
                'height' => 640,
                'alt_text' => $alt,
                'kind' => 'image',
                'is_primary' => true,
                'sort_order' => 0,
                'original_filename' => $filename,
            ]);

            return;
        }

        ProductMedia::query()->create([
            'product_id' => $product->id,
            'path' => $path,
            'original_filename' => $filename,
            'mime' => 'image/png',
            'size_bytes' => strlen($png),
            'width' => 640,
            'height' => 640,
            'alt_text' => $alt,
            'kind' => 'image',
            'sort_order' => 0,
            'is_primary' => true,
        ]);
    }

    private function makePng(int $width, int $height, int $r, int $g, int $b): string
    {
        if (function_exists('imagecreatetruecolor')) {
            $img = imagecreatetruecolor($width, $height);
            $bg = imagecolorallocate($img, $r, $g, $b);
            imagefilledrectangle($img, 0, 0, $width, $height, $bg);
            $fg = imagecolorallocate($img, 255, 255, 255);
            imagestring($img, 5, 24, (int) ($height / 2) - 8, 'ShopMind Demo', $fg);
            ob_start();
            imagepng($img);
            imagedestroy($img);

            return (string) ob_get_clean();
        }

        // Minimal 1x1 PNG fallback expanded via pack — solid color not critical without GD.
        return base64_decode(
            'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='
        ) ?: '';
    }
}
