<?php

namespace Tests\Feature\Api\V1\Catalog;

use App\Enums\ProductStatus;
use App\Enums\StaffRole;
use App\Models\Attribute;
use App\Models\AuditEvent;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\User;
use App\Support\Money;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AdminCatalogTest extends TestCase
{
    use RefreshDatabase;

    private function actingAsCatalogManager(): User
    {
        $user = User::factory()->staff(StaffRole::Manager)->create([
            'email' => 'manager@shopmind.local',
            'password' => 'Password1',
        ]);

        $this->actingAs($user);

        return $user;
    }

    public function test_support_staff_cannot_manage_catalog(): void
    {
        $support = User::factory()->staff(StaffRole::Support)->create();
        $this->actingAs($support);

        $this->postJson('/api/v1/staff/catalog/products', [
            'name' => 'Blocked',
        ])->assertForbidden();
    }

    public function test_manager_can_create_publish_and_list_product(): void
    {
        $this->actingAsCatalogManager();
        $brand = Brand::factory()->create();
        $category = Category::factory()->create();

        $create = $this->postJson('/api/v1/staff/catalog/products', [
            'name' => 'Nova Ultrabook X1',
            'brand_id' => $brand->id,
            'category_id' => $category->id,
            'summary' => 'Fictional demo notebook.',
            'seo_title' => 'Nova Ultrabook',
            'variants' => [
                [
                    'sku' => 'SKU-NOVA-X1',
                    'name' => 'Default',
                    'price_amount_minor' => Money::toMinor(89999),
                    'is_default' => true,
                ],
            ],
        ]);

        $create->assertCreated()
            ->assertJsonPath('data.status', 'draft')
            ->assertJsonPath('data.variants.0.sku', 'SKU-NOVA-X1');

        $productId = $create->json('data.id');

        $this->postJson("/api/v1/staff/catalog/products/{$productId}/status", [
            'status' => 'published',
        ])->assertOk()
            ->assertJsonPath('data.status', 'published');

        $this->assertDatabaseHas('audit_events', [
            'action' => 'catalog.product.published',
            'subject_id' => $productId,
        ]);

        $this->getJson('/api/v1/catalog/products')
            ->assertOk()
            ->assertJsonFragment(['slug' => $create->json('data.slug')]);
    }

    public function test_cannot_publish_without_active_variant(): void
    {
        $this->actingAsCatalogManager();
        $product = Product::factory()->draft()->create();

        $this->postJson("/api/v1/staff/catalog/products/{$product->id}/status", [
            'status' => 'published',
        ])->assertStatus(422)
            ->assertJsonPath('code', 'product_not_publishable');
    }

    public function test_variant_sku_must_be_unique(): void
    {
        $this->actingAsCatalogManager();
        $product = Product::factory()->draft()->create();
        ProductVariant::factory()->create([
            'product_id' => $product->id,
            'sku' => 'SKU-DUP-1',
        ]);

        $other = Product::factory()->draft()->create();

        $this->postJson("/api/v1/staff/catalog/products/{$other->id}/variants", [
            'sku' => 'SKU-DUP-1',
            'name' => 'Clash',
            'price_amount_minor' => 1000,
        ])->assertStatus(422)
            ->assertJsonPath('code', 'sku_taken');
    }

    public function test_category_hierarchy_and_spec_templates(): void
    {
        $this->actingAsCatalogManager();

        $parent = $this->postJson('/api/v1/staff/catalog/categories', [
            'name' => 'Electronics',
            'slug' => 'electronics',
        ])->assertCreated()->json('data');

        $child = $this->postJson('/api/v1/staff/catalog/categories', [
            'name' => 'Phones',
            'slug' => 'phones',
            'parent_id' => $parent['id'],
        ])->assertCreated()->json('data');

        $this->putJson("/api/v1/staff/catalog/categories/{$child['id']}/specification-templates", [
            'templates' => [
                ['label' => 'Display Size', 'group_name' => 'Display', 'value_type' => 'text', 'is_required' => true],
                ['label' => 'Battery mAh', 'group_name' => 'Power', 'value_type' => 'number'],
            ],
        ])->assertOk()
            ->assertJsonPath('data.specification_templates.0.label', 'Display Size');
    }

    public function test_attribute_and_brand_crud(): void
    {
        $this->actingAsCatalogManager();

        $this->postJson('/api/v1/staff/catalog/brands', [
            'name' => 'Fixture Audio Co',
        ])->assertCreated()->assertJsonPath('data.slug', 'fixture-audio-co');

        $attr = $this->postJson('/api/v1/staff/catalog/attributes', [
            'name' => 'Color',
            'code' => 'color',
            'type' => 'enum',
            'is_filterable' => true,
            'options' => [
                ['value' => 'black', 'label' => 'Black'],
                ['value' => 'silver', 'label' => 'Silver'],
            ],
        ])->assertCreated();

        $this->assertSame(2, Attribute::query()->find($attr->json('data.id'))->options()->count());
    }

    public function test_secure_media_upload_and_rejection(): void
    {
        Storage::fake('public');
        $this->actingAsCatalogManager();
        $product = Product::factory()->draft()->create();

        $ok = UploadedFile::fake()->image('hero.jpg', 800, 600);
        $this->post('/api/v1/staff/catalog/products/'.$product->id.'/media', [
            'file' => $ok,
            'alt_text' => 'Hero',
            'is_primary' => true,
        ], ['Accept' => 'application/json'])->assertCreated()
            ->assertJsonPath('data.alt_text', 'Hero')
            ->assertJsonPath('data.is_primary', true);

        $this->assertDatabaseHas('audit_events', [
            'action' => 'catalog.media.uploaded',
        ]);

        $bad = UploadedFile::fake()->create('notes.pdf', 100, 'application/pdf');
        $this->post('/api/v1/staff/catalog/products/'.$product->id.'/media', [
            'file' => $bad,
        ], ['Accept' => 'application/json'])->assertStatus(422);
    }

    public function test_bulk_update_is_idempotent_and_audited(): void
    {
        $this->actingAsCatalogManager();
        $a = Product::factory()->draft()->create(['name' => 'A']);
        ProductVariant::factory()->create(['product_id' => $a->id, 'sku' => 'SKU-BULK-A', 'is_default' => true]);
        $b = Product::factory()->draft()->create(['name' => 'B']);

        $payload = [
            'idempotency_key' => 'bulk-test-1',
            'updates' => [
                ['id' => $a->id, 'fields' => ['is_featured' => true, 'status' => 'published']],
                ['id' => $b->id, 'fields' => ['name' => 'B Renamed']],
            ],
        ];

        $first = $this->postJson('/api/v1/staff/catalog/products/bulk', $payload)
            ->assertStatus(202)
            ->json('data');

        $second = $this->postJson('/api/v1/staff/catalog/products/bulk', $payload)
            ->assertStatus(202)
            ->json('data');

        $this->assertSame($first['job_uuid'], $second['job_uuid']);
        $this->assertSame('completed', $first['status']);

        $this->assertTrue($a->fresh()->is_featured);
        $this->assertSame(ProductStatus::Published, $a->fresh()->status);
        $this->assertSame('B Renamed', $b->fresh()->name);

        $this->assertGreaterThan(0, AuditEvent::query()->where('action', 'like', 'catalog.%')->count());
    }

    public function test_draft_not_exposed_on_public_after_create(): void
    {
        $this->actingAsCatalogManager();
        $created = $this->postJson('/api/v1/staff/catalog/products', [
            'name' => 'Still Draft',
            'variants' => [
                ['sku' => 'SKU-DRAFT-9', 'name' => 'Default', 'price_amount_minor' => 5000],
            ],
        ])->assertCreated();

        $this->getJson('/api/v1/catalog/products/'.$created->json('data.slug'))
            ->assertNotFound();
    }
}
