<?php

namespace Tests\Feature\Api\V1\Admin;

use App\Enums\StaffRole;
use App\Models\Attribute;
use App\Models\AttributeOption;
use App\Models\CmsMediaAsset;
use App\Models\Product;
use App\Models\ProductAttributeValue;
use App\Models\ProductMedia;
use App\Models\ProductVariant;
use App\Models\User;
use App\Support\RichTextSanitizer;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class F1_1ProductEditorTest extends TestCase
{
    use RefreshDatabase;

    private const PNG_1PX = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

    /** @return array{color: Attribute, size: Attribute, red: AttributeOption, blue: AttributeOption, m: AttributeOption} */
    private function axes(): array
    {
        $color = Attribute::query()->create(['code' => 'color', 'name' => 'Color', 'type' => 'select', 'input_type' => 'select', 'is_variant_axis' => true, 'is_active' => true]);
        $size = Attribute::query()->create(['code' => 'size', 'name' => 'Size', 'type' => 'select', 'input_type' => 'select', 'is_variant_axis' => true, 'is_active' => true]);

        return [
            'color' => $color,
            'size' => $size,
            'red' => AttributeOption::query()->create(['attribute_id' => $color->id, 'value' => 'red', 'label' => 'Red', 'sort_order' => 0]),
            'blue' => AttributeOption::query()->create(['attribute_id' => $color->id, 'value' => 'blue', 'label' => 'Blue', 'sort_order' => 1]),
            'm' => AttributeOption::query()->create(['attribute_id' => $size->id, 'value' => 'm', 'label' => 'M', 'sort_order' => 0]),
        ];
    }

    private function actingAdmin(): User
    {
        $admin = User::factory()->staff(StaffRole::Admin)->create();
        Sanctum::actingAs($admin);

        return $admin;
    }

    public function test_variable_product_create_persists_variant_combinations_tags_and_sanitized_description(): void
    {
        $this->actingAdmin();
        $a = $this->axes();
        $material = Attribute::query()->create(['code' => 'material', 'name' => 'Material', 'type' => 'text', 'input_type' => 'text', 'is_active' => true]);

        $res = $this->postJson('/api/v1/staff/catalog/products', [
            'name' => 'F1.1 Hoodie',
            'product_type' => 'variable',
            'currency_code' => 'BDT',
            'tags' => ['winter', 'Winter', 'cotton'],
            'description' => '<h2>Fit</h2><p onclick="alert(1)">Soft <strong>fleece</strong><script>alert(1)</script></p>'
                .'<table><tbody><tr><td colspan="2">Chest</td></tr></tbody></table>'
                .'<a href="javascript:alert(1)">x</a><img src="data:image/png;base64,AAAA" alt="bad"><iframe src="https://evil"></iframe>',
            'variants' => [
                [
                    'sku' => 'HOOD-RED-M', 'name' => 'Red / M', 'price_amount_minor' => 250000, 'is_default' => true,
                    'attribute_values' => [
                        ['attribute_id' => $a['color']->id, 'attribute_option_id' => $a['red']->id],
                        ['attribute_id' => $a['size']->id, 'attribute_option_id' => $a['m']->id],
                    ],
                ],
                [
                    'sku' => 'HOOD-BLUE-M', 'name' => 'Blue / M', 'price_amount_minor' => 250000,
                    'attribute_values' => [
                        ['attribute_id' => $a['color']->id, 'attribute_option_id' => $a['blue']->id],
                        ['attribute_id' => $a['size']->id, 'attribute_option_id' => $a['m']->id],
                    ],
                ],
            ],
            'attribute_values' => [
                ['attribute_id' => $material->id, 'value_text' => 'Cotton'],
                ['attribute_id' => $material->id, 'value_text' => 'Polyester'],
            ],
        ])->assertCreated();

        $product = Product::query()->findOrFail($res->json('data.id'));
        $this->assertSame(['winter', 'cotton'], $product->tags);
        $this->assertStringContainsString('<strong>fleece</strong>', (string) $product->description);
        $this->assertStringContainsString('<td colspan="2">Chest</td>', (string) $product->description);
        $this->assertStringNotContainsString('script', (string) $product->description);
        $this->assertStringNotContainsString('onclick', (string) $product->description);
        $this->assertStringNotContainsString('javascript:', (string) $product->description);
        $this->assertStringNotContainsString('iframe', (string) $product->description);
        $this->assertStringNotContainsString('data:image', (string) $product->description);

        $red = ProductVariant::query()->where('sku', 'HOOD-RED-M')->firstOrFail();
        $this->assertSame(2, ProductAttributeValue::query()->where('product_variant_id', $red->id)->count());
        $this->assertSame(2, ProductAttributeValue::query()->where('product_id', $product->id)->whereNull('product_variant_id')->count());

        // Product-level attribute sync must not wipe variant-defining rows.
        $this->patchJson("/api/v1/staff/catalog/products/{$product->id}", [
            'attribute_values' => [['attribute_id' => $material->id, 'value_text' => 'Organic cotton']],
        ])->assertOk();
        $this->assertSame(4, ProductAttributeValue::query()->where('product_id', $product->id)->whereNotNull('product_variant_id')->count());
        $this->assertSame(1, ProductAttributeValue::query()->where('product_id', $product->id)->whereNull('product_variant_id')->count());

        $this->getJson("/api/v1/staff/catalog/products/{$product->id}")
            ->assertOk()
            ->assertJsonPath('data.tags', ['winter', 'cotton']);
    }

    public function test_duplicate_variant_combination_is_rejected_without_orphan_variant(): void
    {
        $this->actingAdmin();
        $a = $this->axes();
        $res = $this->postJson('/api/v1/staff/catalog/products', [
            'name' => 'Combo Guard Tee',
            'product_type' => 'variable',
            'variants' => [[
                'sku' => 'TEE-RED-M', 'name' => 'Red / M', 'price_amount_minor' => 1000,
                'attribute_values' => [
                    ['attribute_id' => $a['color']->id, 'attribute_option_id' => $a['red']->id],
                    ['attribute_id' => $a['size']->id, 'attribute_option_id' => $a['m']->id],
                ],
            ]],
        ])->assertCreated();
        $productId = $res->json('data.id');

        $this->postJson("/api/v1/staff/catalog/products/{$productId}/variants", [
            'sku' => 'TEE-RED-M-2', 'name' => 'Red / M again', 'price_amount_minor' => 1000,
            'attribute_values' => [
                ['attribute_id' => $a['size']->id, 'attribute_option_id' => $a['m']->id],
                ['attribute_id' => $a['color']->id, 'attribute_option_id' => $a['red']->id],
            ],
        ])->assertStatus(422)->assertJsonPath('code', 'duplicate_variant_combination');

        $this->assertFalse(ProductVariant::withTrashed()->where('sku', 'TEE-RED-M-2')->exists());

        // Option from a different attribute is rejected.
        $this->postJson("/api/v1/staff/catalog/products/{$productId}/variants", [
            'sku' => 'TEE-BAD', 'name' => 'Bad', 'price_amount_minor' => 1000,
            'attribute_values' => [['attribute_id' => $a['size']->id, 'attribute_option_id' => $a['blue']->id]],
        ])->assertStatus(422)->assertJsonPath('code', 'invalid_attribute_option');
        $this->assertFalse(ProductVariant::withTrashed()->where('sku', 'TEE-BAD')->exists());

        $this->postJson("/api/v1/staff/catalog/products/{$productId}/variants", [
            'sku' => 'TEE-BLUE-M', 'name' => 'Blue / M', 'price_amount_minor' => 1000,
            'attribute_values' => [
                ['attribute_id' => $a['color']->id, 'attribute_option_id' => $a['blue']->id],
                ['attribute_id' => $a['size']->id, 'attribute_option_id' => $a['m']->id],
            ],
        ])->assertCreated();
    }

    public function test_library_attach_copies_file_and_removal_keeps_source_asset(): void
    {
        Storage::fake('public');
        $this->actingAdmin();

        $png = base64_decode(self::PNG_1PX);
        Storage::disk('public')->put('cms/media/source.png', $png);
        $cmsAsset = CmsMediaAsset::query()->create([
            'disk' => 'public', 'path' => 'cms/media/source.png', 'filename' => 'source.png',
            'mime' => 'image/png', 'size_bytes' => strlen($png), 'alt_text' => 'Shared hero',
        ]);

        $product = Product::query()->create(['name' => 'Attach Target', 'slug' => 'attach-target', 'status' => 'draft', 'currency_code' => 'BDT']);
        $variant = $product->variants()->create(['sku' => 'ATT-1', 'name' => 'Default', 'price_amount_minor' => 100, 'currency_code' => 'BDT', 'is_default' => true]);

        $res = $this->postJson("/api/v1/staff/catalog/products/{$product->id}/media/attach", [
            'source' => 'cms',
            'source_media_id' => $cmsAsset->id,
            'product_variant_id' => $variant->id,
        ])->assertCreated()
            ->assertJsonPath('data.product_variant_id', $variant->id)
            ->assertJsonPath('data.alt_text', 'Shared hero')
            ->assertJsonPath('data.is_primary', true);

        $media = ProductMedia::query()->findOrFail($res->json('data.id'));
        $this->assertNotSame('cms/media/source.png', $media->path);
        Storage::disk('public')->assertExists($media->path);

        $this->deleteJson("/api/v1/staff/catalog/products/{$product->id}/media/{$media->id}")->assertOk();
        Storage::disk('public')->assertMissing($media->path);
        Storage::disk('public')->assertExists('cms/media/source.png');

        // Catalog-library source: copy from another product's media.
        Storage::disk('public')->put('catalog/products/999/other.png', $png);
        $other = Product::query()->create(['name' => 'Other', 'slug' => 'other-src', 'status' => 'draft', 'currency_code' => 'BDT']);
        $source = ProductMedia::query()->create(['product_id' => $other->id, 'path' => 'catalog/products/999/other.png', 'mime' => 'image/png', 'kind' => 'image', 'sort_order' => 0, 'is_primary' => true]);
        $copy = $this->postJson("/api/v1/staff/catalog/products/{$product->id}/media/attach", [
            'source' => 'catalog', 'source_media_id' => $source->id, 'alt_text' => 'Copied',
        ])->assertCreated();
        $this->assertSame($other->id, $source->fresh()->product_id);
        $this->assertSame($product->id, $copy->json('data.product_id'));
    }

    public function test_media_variant_assignment_is_scoped_to_owning_product(): void
    {
        Storage::fake('public');
        $this->actingAdmin();
        $product = Product::query()->create(['name' => 'Scoped', 'slug' => 'scoped', 'status' => 'draft', 'currency_code' => 'BDT']);
        $variant = $product->variants()->create(['sku' => 'SC-1', 'name' => 'A', 'price_amount_minor' => 100, 'currency_code' => 'BDT']);
        $foreign = Product::query()->create(['name' => 'Foreign', 'slug' => 'foreign', 'status' => 'draft', 'currency_code' => 'BDT']);
        $foreignVariant = $foreign->variants()->create(['sku' => 'FR-1', 'name' => 'B', 'price_amount_minor' => 100, 'currency_code' => 'BDT']);
        $media = ProductMedia::query()->create(['product_id' => $product->id, 'path' => 'catalog/products/x.png', 'kind' => 'image', 'sort_order' => 0]);

        $this->patchJson("/api/v1/staff/catalog/media/{$media->id}", ['product_variant_id' => $variant->id])
            ->assertOk()->assertJsonPath('data.product_variant_id', $variant->id);
        $this->patchJson("/api/v1/staff/catalog/media/{$media->id}", ['product_variant_id' => $foreignVariant->id])
            ->assertStatus(422);
        $this->patchJson("/api/v1/staff/catalog/media/{$media->id}", ['product_variant_id' => null])
            ->assertOk()->assertJsonPath('data.product_variant_id', null);
    }

    public function test_unsafe_og_image_scheme_is_rejected(): void
    {
        $this->actingAdmin();
        $this->postJson('/api/v1/staff/catalog/products', [
            'name' => 'Unsafe OG',
            'og_image_path' => 'javascript:alert(1)',
        ])->assertStatus(422)->assertJsonValidationErrors(['og_image_path']);
    }

    public function test_image_reference_fields_reject_unsafe_schemes_across_modules(): void
    {
        $this->actingAdmin();
        foreach (['javascript:alert(1)', 'data:image/png;base64,AAAA', '//evil.test/a.png', 'a.png" onerror="x'] as $bad) {
            $this->postJson('/api/v1/staff/catalog/categories', ['name' => 'Cat '.md5($bad), 'image_path' => $bad])
                ->assertStatus(422)->assertJsonValidationErrors(['image_path']);
            $this->postJson('/api/v1/staff/catalog/brands', ['name' => 'Brand '.md5($bad), 'logo_path' => $bad])
                ->assertStatus(422)->assertJsonValidationErrors(['logo_path']);
            $this->postJson('/api/v1/staff/cms/articles', ['title' => 'Art', 'hero_image_path' => $bad, 'og_image_path' => $bad])
                ->assertStatus(422)->assertJsonValidationErrors(['hero_image_path', 'og_image_path']);
            $this->putJson('/api/v1/staff/settings', ['group' => 'store', 'key' => 'logo_url', 'value' => $bad])
                ->assertStatus(422)->assertJsonValidationErrors(['value']);
        }

        $this->postJson('/api/v1/staff/catalog/categories', ['name' => 'Cat ok', 'image_path' => 'cms/media/cat.webp'])->assertCreated();
        $this->postJson('/api/v1/staff/catalog/brands', ['name' => 'Brand ok', 'logo_path' => 'https://cdn.example.com/logo.png'])->assertCreated();
        $this->postJson('/api/v1/staff/cms/articles', ['title' => 'Art ok', 'hero_image_path' => '/storage/cms/hero.jpg'])->assertCreated();
        $this->putJson('/api/v1/staff/settings', ['group' => 'store', 'key' => 'logo_url', 'value' => 'https://cdn.example.com/logo.svg'])->assertOk();
        $this->putJson('/api/v1/staff/settings', ['group' => 'store', 'key' => 'logo_url', 'value' => ''])->assertOk();
    }

    public function test_rich_text_sanitizer_allowlist(): void
    {
        $this->assertSame('', RichTextSanitizer::sanitize('   '));
        $this->assertNull(RichTextSanitizer::sanitize(null));
        $out = (string) RichTextSanitizer::sanitize('<p style="color:red" class="x">Hi <custom-el>there</custom-el></p><a href="https://example.com" target="_self" onmouseover="x()">ok</a><a href=" JaVa script:alert(1)">no</a>');
        $this->assertSame('<p>Hi there</p><a href="https://example.com" target="_blank" rel="noopener noreferrer">ok</a><a>no</a>', $out);
    }
}
