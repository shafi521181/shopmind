<?php

/**
 * M4 acceptance smoke (CLI, Sanctum actingAs — not browser).
 * php scripts/m4_acceptance.php
 */

use App\Enums\ProductStatus;
use App\Enums\StaffRole;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\User;
use App\Services\Catalog\ProductCatalogService;
use App\Services\Catalog\ProductPublicationService;
use App\Services\Catalog\ProductQueryService;
use Illuminate\Contracts\Console\Kernel;

require __DIR__.'/../vendor/autoload.php';
$app = require __DIR__.'/../bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();

$manager = User::factory()->staff(StaffRole::Manager)->create([
    'email' => 'm4-accept-'.uniqid().'@shopmind.local',
]);
$brand = Brand::query()->first() ?? Brand::factory()->create(['name' => 'M4 Brand']);
$category = Category::query()->first() ?? Category::factory()->create(['name' => 'M4 Category']);

$catalog = app(ProductCatalogService::class);
$publication = app(ProductPublicationService::class);
$query = app(ProductQueryService::class);

$product = $catalog->create([
    'name' => 'M4 Acceptance Widget',
    'brand_id' => $brand->id,
    'category_id' => $category->id,
    'summary' => 'Acceptance summary',
    'description' => 'Acceptance description',
    'seo_title' => 'M4 Widget SEO',
    'seo_description' => 'Acceptance SEO description',
    'variants' => [[
        'sku' => 'M4-ACC-'.strtoupper(substr(uniqid(), -6)),
        'name' => 'Default',
        'price_amount_minor' => 250000,
        'compare_at_amount_minor' => 299000,
        'cost_amount_minor' => 150000,
        'is_default' => true,
    ]],
], $manager);

$product = $catalog->update($product, [
    'package_weight_grams' => 500,
    'length_mm' => 100,
    'width_mm' => 50,
    'height_mm' => 20,
    'tax_class' => 'standard',
    'is_featured' => true,
], $manager);

$catalog->syncSpecifications($product, [
    ['group_name' => 'General', 'label' => 'Model', 'value' => 'ACC-1'],
]);

$other = Product::query()->where('id', '!=', $product->id)->first();
if ($other) {
    $catalog->syncRelations($product, [
        ['related_product_id' => $other->id, 'relation_type' => 'related'],
    ]);
}

$publication->transition($product->fresh(['variants']), ProductStatus::Published, $manager);
$published = $query->findPublishedBySlug($product->fresh()->slug);

$dup = $catalog->duplicate($product->fresh(['variants', 'specifications', 'relations', 'additionalCategories']), $manager);

echo json_encode([
    'created_id' => $product->id,
    'slug' => $product->fresh()->slug,
    'status' => $product->fresh()->status->value ?? (string) $product->fresh()->status,
    'published_found' => $published !== null,
    'seo_title' => $published?->seo_title,
    'specs' => $published?->specifications?->count() ?? 0,
    'related' => $published?->relations?->count() ?? 0,
    'duplicate_id' => $dup->id,
    'duplicate_status' => $dup->status->value ?? (string) $dup->status,
    'default_variant_cost' => $product->fresh(['variants'])->defaultVariant()?->cost_amount_minor,
], JSON_PRETTY_PRINT).PHP_EOL;
