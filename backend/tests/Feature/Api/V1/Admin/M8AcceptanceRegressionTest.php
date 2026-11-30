<?php

namespace Tests\Feature\Api\V1\Admin;

use App\Enums\StaffRole;
use App\Models\Brand;
use App\Models\Category;
use App\Models\CmsPage;
use App\Models\InventoryBalance;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\Role;
use App\Models\User;
use App\Models\Warehouse;
use App\Services\Cms\SectionRegistry;
use App\Support\Money;
use Database\Seeders\RbacSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class M8AcceptanceRegressionTest extends TestCase
{
    use RefreshDatabase;

    private function admin(): User
    {
        $this->seed(RbacSeeder::class);
        $admin = User::factory()->staff(StaffRole::Admin)->create();
        $role = Role::query()->where('slug', 'admin')->first();
        if ($role) {
            $admin->roles()->sync([$role->id]);
        }

        return $admin;
    }

    public function test_sanctum_bearer_token_request_does_not_require_session_store(): void
    {
        $admin = $this->admin();
        $token = $admin->createToken('m8-bearer-regression')->plainTextToken;

        $this->withHeader('Authorization', 'Bearer '.$token)
            ->getJson('/api/v1/staff/analytics/dashboard?channel=all')
            ->assertOk()
            ->assertJsonStructure(['data' => ['metrics', 'definitions']]);
    }

    public function test_all_31_canonical_cms_section_types_validate_and_strip_commerce_authority(): void
    {
        $registry = app(SectionRegistry::class);
        $defs = $registry->all();

        $this->assertCount(31, $defs);

        foreach ($defs as $type => $def) {
            $payload = $registry->validatePayload($type, [
                'inventory' => ['should_strip' => true],
                'price_override' => 1,
                'stock' => 999,
                'payment' => ['bypass' => true],
            ], [], strict: true);

            $this->assertSame($type, $payload['type']);
            $this->assertArrayNotHasKey('inventory', $payload['content']);
            $this->assertArrayNotHasKey('price_override', $payload['content']);
            $this->assertArrayNotHasKey('stock', $payload['content']);
            $this->assertArrayNotHasKey('payment', $payload['content']);
        }
    }

    public function test_full_product_pim_lifecycle_storefront_pdp_and_variant_order_guard(): void
    {
        $admin = $this->admin();
        $this->actingAs($admin);

        $brand = Brand::factory()->create(['name' => 'M8 Studio', 'slug' => 'm8-studio', 'is_active' => true]);
        $category = Category::factory()->create(['name' => 'M8 Wearables', 'slug' => 'm8-wearables', 'is_active' => true]);
        $warehouse = Warehouse::factory()->create(['code' => 'WH-M8', 'is_default' => true]);

        $created = $this->postJson('/api/v1/staff/catalog/products', [
            'name' => 'M8 Smart Watch',
            'slug' => 'm8-smart-watch',
            'brand_id' => $brand->id,
            'category_id' => $category->id,
            'short_description' => 'Precision wellness wearable.',
            'description' => 'Detailed M8 product body.',
            'variants' => [[
                'sku' => 'M8-WATCH-01',
                'name' => 'Obsidian 44mm',
                'price_amount_minor' => Money::toMinor(4500),
                'compare_at_amount_minor' => Money::toMinor(5200),
                'cost_amount_minor' => Money::toMinor(2800),
                'is_default' => true,
            ]],
        ])->assertCreated()->json('data');

        $variantId = $created['variants'][0]['id'];
        InventoryBalance::query()->create([
            'warehouse_id' => $warehouse->id,
            'product_variant_id' => $variantId,
            'on_hand' => 15,
            'reserved' => 0,
        ]);

        $this->patchJson("/api/v1/staff/catalog/products/{$created['id']}", [
            'seo_title' => 'M8 Smart Watch Bangladesh',
            'seo_description' => 'Buy M8 Smart Watch in BDT.',
            'is_featured' => true,
            'package_weight_grams' => 320,
            'warranty_months' => 12,
        ])->assertOk()->assertJsonPath('data.is_featured', true);

        $this->putJson("/api/v1/staff/catalog/products/{$created['id']}/specifications", [
            'specifications' => [
                ['label' => 'Display', 'value' => 'AMOLED 1.43"', 'group_name' => 'Hardware', 'sort_order' => 1],
            ],
        ])->assertOk();

        $this->postJson("/api/v1/staff/catalog/products/{$created['id']}/status", [
            'status' => 'published',
        ])->assertOk()->assertJsonPath('data.status', 'published');

        // Storefront public PDP matches authoritative saved data
        $this->getJson('/api/v1/catalog/products/m8-smart-watch')
            ->assertOk()
            ->assertJsonPath('data.name', 'M8 Smart Watch')
            ->assertJsonPath('data.seo.title', 'M8 Smart Watch Bangladesh')
            ->assertJsonPath('data.variants.0.sku', 'M8-WATCH-01');

        // Variant referenced by an order cannot be deleted
        $customer = User::factory()->create();
        $order = Order::factory()->create(['user_id' => $customer->id, 'warehouse_id' => $warehouse->id]);
        OrderItem::query()->create([
            'order_id' => $order->id,
            'product_variant_id' => $variantId,
            'sku' => 'M8-WATCH-01',
            'name_snapshot' => 'Obsidian 44mm',
            'quantity' => 1,
            'unit_price_amount_minor' => Money::toMinor(4500),
            'line_total_amount_minor' => Money::toMinor(4500),
            'currency_code' => 'BDT',
        ]);

        $this->deleteJson("/api/v1/staff/catalog/products/{$created['id']}/variants/{$variantId}")
            ->assertStatus(422);

        // Duplicate + Archive
        $dup = $this->postJson("/api/v1/staff/catalog/products/{$created['id']}/duplicate")
            ->assertCreated()
            ->json('data');
        $this->postJson("/api/v1/staff/catalog/products/{$dup['id']}/status", ['status' => 'archived'])
            ->assertOk()
            ->assertJsonPath('data.status', 'archived');
    }

    public function test_datatable_pagination_returns_complete_non_overlapping_pages(): void
    {
        $admin = $this->admin();
        $this->actingAs($admin);

        Product::factory()->count(25)->create();

        $p1 = $this->getJson('/api/v1/staff/catalog/products?per_page=10&page=1&sort=id&dir=asc')->assertOk();
        $p2 = $this->getJson('/api/v1/staff/catalog/products?per_page=10&page=2&sort=id&dir=asc')->assertOk();
        $p3 = $this->getJson('/api/v1/staff/catalog/products?per_page=10&page=3&sort=id&dir=asc')->assertOk();

        $ids1 = collect($p1->json('data'))->pluck('id');
        $ids2 = collect($p2->json('data'))->pluck('id');
        $ids3 = collect($p3->json('data'))->pluck('id');

        $this->assertSame(25, (int) $p1->json('meta.total'));
        $this->assertCount(10, $ids1);
        $this->assertCount(10, $ids2);
        $this->assertCount(5, $ids3);

        $merged = $ids1->merge($ids2)->merge($ids3);
        $this->assertSame(25, $merged->unique()->count());
    }

    public function test_cms_page_draft_preview_publish_and_rollback_pipeline(): void
    {
        $admin = $this->admin();
        $this->actingAs($admin);

        $page = $this->postJson('/api/v1/staff/cms/pages', [
            'title' => 'M8 Editorial Landing',
            'slug' => 'm8-editorial-landing',
            'locale' => 'en',
        ])->assertCreated()->json('data');

        $this->postJson("/api/v1/staff/cms/pages/{$page['id']}/sections/batch", [
            'sections' => [
                [
                    'key' => 'hero_main',
                    'type' => 'editorial_hero',
                    'content' => ['headline' => 'Initial M8 Headline'],
                    'is_enabled' => true,
                    'sort_order' => 1,
                ],
            ],
        ])->assertOk();

        $this->postJson("/api/v1/staff/cms/pages/{$page['id']}/submit")->assertOk();
        $this->postJson("/api/v1/staff/cms/pages/{$page['id']}/approve")->assertOk();
        $this->postJson("/api/v1/staff/cms/pages/{$page['id']}/publish")
            ->assertOk()
            ->assertJsonPath('data.workflow_status', 'published');

        $this->getJson('/api/v1/cms/pages/m8-editorial-landing?locale=en')
            ->assertOk()
            ->assertJsonPath('data.page.sections.0.content.headline', 'Initial M8 Headline');

        $revisions = $this->getJson("/api/v1/staff/cms/pages/{$page['id']}/revisions")->assertOk()->json('data');
        $this->assertNotEmpty($revisions);
        $this->postJson("/api/v1/staff/cms/pages/{$page['id']}/rollback", [
            'version' => $revisions[0]['version'],
        ])->assertOk()->assertJsonPath('data.workflow_status', 'draft');
    }
}
