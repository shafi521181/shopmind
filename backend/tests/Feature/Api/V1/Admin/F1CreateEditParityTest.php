<?php

namespace Tests\Feature\Api\V1\Admin;

use App\Enums\StaffRole;
use App\Http\Requests\Catalog\StoreProductRequest;
use App\Http\Requests\Catalog\UpdateProductRequest;
use App\Models\Attribute;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Permission;
use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class F1CreateEditParityTest extends TestCase
{
    use RefreshDatabase;

    public function test_store_and_update_product_requests_share_pim_rules(): void
    {
        $storeRules = array_keys((new StoreProductRequest)->rules());
        $updateRules = array_keys((new UpdateProductRequest)->rules());

        $sharedPimKeys = [
            'name',
            'slug',
            'summary',
            'description',
            'brand_id',
            'category_id',
            'additional_category_ids',
            'product_type',
            'visibility',
            'tax_class',
            'shipping_class',
            'package_weight_grams',
            'length_mm',
            'width_mm',
            'height_mm',
            'is_fragile',
            'warranty_months',
            'warranty_text',
            'low_stock_threshold',
            'seo_title',
            'seo_description',
            'seo_keywords',
            'canonical_url',
            'og_image_path',
            'search_visibility',
            'is_featured',
            'ai_recommendation_eligible',
            'ai_content_status',
            'specifications',
            'attribute_values',
            'relations',
        ];

        foreach ($sharedPimKeys as $key) {
            $this->assertContains($key, $storeRules, "StoreProductRequest missing PIM rule key: {$key}");
            $this->assertContains($key, $updateRules, "UpdateProductRequest missing PIM rule key: {$key}");
        }
    }

    public function test_product_create_persists_all_10_pim_sections_and_publishes_to_storefront(): void
    {
        $admin = User::factory()->staff(StaffRole::Admin)->create();
        Sanctum::actingAs($admin);

        $brand = Brand::query()->create(['name' => 'F1 Brand', 'slug' => 'f1-brand', 'is_active' => true]);
        $catPrimary = Category::query()->create(['name' => 'F1 Primary', 'slug' => 'f1-primary', 'is_active' => true]);
        $catExtra = Category::query()->create(['name' => 'F1 Extra', 'slug' => 'f1-extra', 'is_active' => true]);
        $related = Product::query()->create([
            'name' => 'Companion Product',
            'slug' => 'companion-product',
            'status' => 'published',
            'currency_code' => 'BDT',
            'default_price_amount_minor' => 50000,
        ]);
        $attr = Attribute::query()->create([
            'code' => 'material',
            'name' => 'Material',
            'type' => 'text',
            'input_type' => 'text',
            'is_filterable' => true,
            'is_active' => true,
        ]);

        $createPayload = [
            'name' => 'Enterprise PIM Keyboard',
            'slug' => 'enterprise-pim-keyboard',
            'summary' => 'Tactile hot-swap mechanical keyboard',
            'description' => 'Full enterprise PIM specification description.',
            'brand_id' => $brand->id,
            'category_id' => $catPrimary->id,
            'additional_category_ids' => [$catExtra->id],
            'product_type' => 'variable',
            'visibility' => 'catalog',
            'is_featured' => true,
            'search_visibility' => true,
            'tax_class' => 'electronics-vat',
            'shipping_class' => 'fragile-express',
            'package_weight_grams' => 920,
            'length_mm' => 360,
            'width_mm' => 140,
            'height_mm' => 45,
            'is_fragile' => true,
            'warranty_months' => 24,
            'warranty_text' => '24 months official distributor warranty',
            'low_stock_threshold' => 8,
            'seo_title' => 'Enterprise PIM Keyboard | ShopMind',
            'seo_description' => 'Buy Enterprise PIM Keyboard with verified specs.',
            'seo_keywords' => 'keyboard, mechanical, pim',
            'canonical_url' => 'https://shopmind.local/products/enterprise-pim-keyboard',
            'og_image_path' => 'catalog/og/keyboard.webp',
            'ai_recommendation_eligible' => true,
            'ai_content_status' => 'approved',
            'currency_code' => 'BDT',
            'variants' => [
                [
                    'sku' => 'KB-F1-BLK',
                    'name' => 'Obsidian Black',
                    'barcode' => '880011223344',
                    'status' => 'active',
                    'is_default' => true,
                    'price_amount_minor' => 850000,
                    'compare_at_amount_minor' => 990000,
                    'cost_amount_minor' => 520000,
                    'weight_grams' => 880,
                ],
            ],
            'specifications' => [
                ['group_name' => 'Switch', 'label' => 'Actuation', 'value' => '45g Tactile', 'sort_order' => 0],
            ],
            'attribute_values' => [
                ['attribute_id' => $attr->id, 'value_text' => 'CNC Aluminum'],
            ],
            'relations' => [
                ['related_product_id' => $related->id, 'relation_type' => 'upsell', 'sort_order' => 0],
            ],
        ];

        $createRes = $this->postJson('/api/v1/staff/catalog/products', $createPayload);
        $createRes->assertStatus(201)
            ->assertJsonPath('data.name', 'Enterprise PIM Keyboard')
            ->assertJsonPath('data.og_image_path', 'catalog/og/keyboard.webp')
            ->assertJsonPath('data.tax_class', 'electronics-vat')
            ->assertJsonPath('data.shipping_class', 'fragile-express')
            ->assertJsonPath('data.warranty_months', 24)
            ->assertJsonPath('data.low_stock_threshold', 8)
            ->assertJsonPath('data.ai_content_status', 'approved');

        $productId = $createRes->json('data.id');

        $showRes = $this->getJson("/api/v1/staff/catalog/products/{$productId}");
        $showRes->assertOk()
            ->assertJsonPath('data.additional_categories.0.id', $catExtra->id)
            ->assertJsonPath('data.specifications.0.label', 'Actuation')
            ->assertJsonPath('data.attribute_values.0.value_text', 'CNC Aluminum')
            ->assertJsonPath('data.relations.0.related_product_id', $related->id)
            ->assertJsonPath('data.variants.0.cost_amount_minor', 520000);

        $updateRes = $this->patchJson("/api/v1/staff/catalog/products/{$productId}", [
            'seo_title' => 'Updated PIM Keyboard SEO',
            'og_image_path' => 'catalog/og/keyboard-v2.webp',
            'warranty_months' => 36,
        ]);
        $updateRes->assertOk()
            ->assertJsonPath('data.seo_title', 'Updated PIM Keyboard SEO')
            ->assertJsonPath('data.og_image_path', 'catalog/og/keyboard-v2.webp')
            ->assertJsonPath('data.warranty_months', 36);

        $this->postJson("/api/v1/staff/catalog/products/{$productId}/status", ['status' => 'published'])
            ->assertOk()
            ->assertJsonPath('data.status', 'published');

        $publicRes = $this->getJson('/api/v1/catalog/products/enterprise-pim-keyboard');
        $publicRes->assertOk()
            ->assertJsonPath('data.seo.title', 'Updated PIM Keyboard SEO')
            ->assertJsonPath('data.seo.og_image_path', 'catalog/og/keyboard-v2.webp')
            ->assertJsonPath('data.shipping.warranty_months', 36)
            ->assertJsonPath('data.specifications.0.label', 'Actuation');
    }

    public function test_category_brand_warehouse_supplier_coupon_and_rbac_create_update_parity(): void
    {
        $admin = User::factory()->staff(StaffRole::Admin)->create();
        Sanctum::actingAs($admin);

        // Category Create & Update Parity
        $catRes = $this->postJson('/api/v1/staff/catalog/categories', [
            'name' => 'Gaming Gear',
            'description' => 'All gaming peripherals',
            'seo_title' => 'Gaming Gear SEO',
            'sort_order' => 3,
            'is_active' => true,
            'show_on_homepage' => false,
        ])->assertStatus(201);
        $catId = $catRes->json('data.id');
        $this->patchJson("/api/v1/staff/catalog/categories/{$catId}", [
            'seo_keywords' => 'gaming, peripherals',
            'is_active' => false,
        ])->assertOk()->assertJsonPath('data.seo_keywords', 'gaming, peripherals')->assertJsonPath('data.is_active', false);

        // Brand Create & Update Parity
        $brandRes = $this->postJson('/api/v1/staff/catalog/brands', [
            'name' => 'Keychron',
            'website_url' => 'https://keychron.example.com',
            'seo_title' => 'Keychron Official',
            'is_active' => true,
        ])->assertStatus(201);
        $brandId = $brandRes->json('data.id');
        $this->patchJson("/api/v1/staff/catalog/brands/{$brandId}", [
            'website_url' => 'https://www.keychron.example.com',
            'seo_keywords' => 'keychron, keyboards',
        ])->assertOk()->assertJsonPath('data.seo_keywords', 'keychron, keyboards');

        // Warehouse Create & Update Parity
        $whRes = $this->postJson('/api/v1/staff/inventory/warehouses', [
            'code' => 'DHK-F1',
            'name' => 'Dhaka F1 Hub',
            'division' => 'Dhaka',
            'district' => 'Dhaka',
            'address' => 'Plot 12, Tejgaon',
            'phone' => '+8801700000001',
            'is_default' => true,
        ])->assertStatus(201);
        $whId = $whRes->json('data.id');
        $this->patchJson("/api/v1/staff/inventory/warehouses/{$whId}", [
            'address' => 'Plot 14, Tejgaon Industrial',
            'status' => 'active',
        ])->assertOk()->assertJsonPath('data.address', 'Plot 14, Tejgaon Industrial');

        // Coupon Create & Update Parity
        $couponRes = $this->postJson('/api/v1/staff/promotions/coupons', [
            'code' => 'F1PARITY20',
            'discount_type' => 'fixed_off',
            'discount_value' => 20000,
            'min_subtotal_amount_minor' => 100000,
            'max_discount_amount_minor' => 20000,
            'max_redemptions' => 50,
            'max_redemptions_per_user' => 2,
            'stackable' => true,
            'requires_approval' => false,
        ])->assertStatus(201);
        $couponId = $couponRes->json('data.id');
        $this->patchJson("/api/v1/staff/promotions/coupons/{$couponId}", [
            'max_redemptions' => 75,
            'min_subtotal_amount_minor' => 150000,
        ])->assertOk()->assertJsonPath('data.max_redemptions', 75)->assertJsonPath('data.min_subtotal_amount_minor', 150000);

        // RBAC Role Create & Update Parity (permission_ids)
        $perm = Permission::query()->firstOrCreate(
            ['slug' => 'catalog.manage'],
            ['name' => 'Manage catalog', 'group' => 'catalog'],
        );
        $roleRes = $this->postJson('/api/v1/staff/rbac/roles', [
            'name' => 'Catalog Merchandiser',
            'description' => 'Manages catalog only',
            'permission_ids' => [$perm->id],
        ])->assertStatus(201);
        $roleId = $roleRes->json('data.id');
        $this->assertEquals([$perm->id], collect($roleRes->json('data.permissions'))->pluck('id')->all());

        $roleUpd = $this->patchJson("/api/v1/staff/rbac/roles/{$roleId}", [
            'name' => 'Catalog Merchandiser Pro',
            'permission_ids' => [$perm->id],
        ])->assertOk();
        $this->assertEquals('Catalog Merchandiser Pro', $roleUpd->json('data.name'));
        $this->assertEquals([$perm->id], collect($roleUpd->json('data.permissions'))->pluck('id')->all());
    }
}
