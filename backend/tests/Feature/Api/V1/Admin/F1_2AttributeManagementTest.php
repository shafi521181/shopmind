<?php

namespace Tests\Feature\Api\V1\Admin;

use App\Enums\StaffRole;
use App\Models\Attribute;
use App\Models\AttributeOption;
use App\Models\ProductAttributeValue;
use App\Models\ProductVariant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class F1_2AttributeManagementTest extends TestCase
{
    use RefreshDatabase;

    private const BASE = '/api/v1/staff/catalog/attributes';

    private function actingAdmin(): User
    {
        $admin = User::factory()->staff(StaffRole::Admin)->create();
        Sanctum::actingAs($admin);

        return $admin;
    }

    private function createAttribute(string $name, array $extra = []): int
    {
        return (int) $this->postJson(self::BASE, ['name' => $name, 'type' => 'enum', 'input_type' => 'select', 'is_variant_axis' => true] + $extra)
            ->assertCreated()
            ->json('data.id');
    }

    public function test_attribute_create_update_list_and_duplicate_name_prevention(): void
    {
        $this->actingAdmin();
        $id = $this->createAttribute('Material', ['name_translations' => ['bn' => 'উপাদান', 'fr' => 'ignored']]);

        $this->getJson(self::BASE."/{$id}")
            ->assertOk()
            ->assertJsonPath('data.code', 'material')
            ->assertJsonPath('data.name_translations', ['bn' => 'উপাদান']);

        $this->postJson(self::BASE, ['name' => '  material ', 'type' => 'enum'])
            ->assertStatus(422)
            ->assertJsonPath('code', 'attribute_name_taken');
        $this->postJson(self::BASE, ['type' => 'enum'])->assertStatus(422)->assertJsonValidationErrors('name');

        $sizeId = $this->createAttribute('Size');
        $this->patchJson(self::BASE."/{$sizeId}", ['name' => 'MATERIAL'])
            ->assertStatus(422)
            ->assertJsonPath('code', 'attribute_name_taken');
        $this->patchJson(self::BASE."/{$id}", ['name' => 'Material', 'attribute_group_id' => null])->assertOk();
        $this->patchJson(self::BASE."/{$sizeId}", ['name' => 'Garment size'])->assertOk()->assertJsonPath('data.name', 'Garment size');

        // A renamed attribute keeps its code; re-using its old name must still work.
        $this->postJson(self::BASE, ['name' => 'Size', 'type' => 'enum', 'input_type' => 'select'])
            ->assertCreated()
            ->assertJsonPath('data.code', 'size_2');
        $this->postJson(self::BASE, ['name' => 'Sizing', 'code' => 'size', 'type' => 'enum'])
            ->assertStatus(422)
            ->assertJsonPath('code', 'attribute_code_taken');

        AttributeOption::query()->create(['attribute_id' => $id, 'value' => 'leather', 'label' => 'Leather', 'sort_order' => 0]);
        $this->getJson(self::BASE.'?paginated=1&q=leath')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $id)
            ->assertJsonPath('data.0.options.0.label', 'Leather');
    }

    public function test_value_crud_preserves_ids_translations_and_order(): void
    {
        $this->actingAdmin();
        $id = $this->createAttribute('Material');

        $cotton = $this->postJson(self::BASE."/{$id}/values", ['label' => 'Cotton', 'label_translations' => ['bn' => 'সুতি']])
            ->assertCreated()
            ->assertJsonPath('data.value', 'cotton')
            ->assertJsonPath('data.label_translations', ['bn' => 'সুতি'])
            ->json('data.id');
        $leather = $this->postJson(self::BASE."/{$id}/values", ['label' => 'Leather'])->assertCreated()->json('data.id');
        $banglaOnly = $this->postJson(self::BASE."/{$id}/values", ['label' => 'খাদি'])->assertCreated();
        $this->assertNotSame('', $banglaOnly->json('data.value'));

        $this->postJson(self::BASE."/{$id}/values", ['label' => ' COTTON '])
            ->assertStatus(422)
            ->assertJsonPath('code', 'attribute_value_duplicate');
        $this->postJson(self::BASE."/{$id}/values", ['label' => ''])->assertStatus(422)->assertJsonValidationErrors('label');

        $this->patchJson(self::BASE."/{$id}/values/{$cotton}", ['label' => 'Organic Cotton', 'label_translations' => ['bn' => 'অর্গানিক সুতি']])
            ->assertOk()
            ->assertJsonPath('data.id', $cotton)
            ->assertJsonPath('data.label', 'Organic Cotton')
            ->assertJsonPath('data.value', 'cotton')
            ->assertJsonPath('data.label_translations.bn', 'অর্গানিক সুতি');
        $this->patchJson(self::BASE."/{$id}/values/{$leather}", ['label' => 'organic cotton'])
            ->assertStatus(422)
            ->assertJsonPath('code', 'attribute_value_duplicate');
        $this->assertSame(3, AttributeOption::query()->where('attribute_id', $id)->count());

        $bangla = (int) $banglaOnly->json('data.id');
        $this->putJson(self::BASE."/{$id}/values/order", ['ids' => [$leather, $bangla, $cotton]])
            ->assertOk()
            ->assertJsonPath('data.0.id', $leather)
            ->assertJsonPath('data.2.id', $cotton);
        $this->putJson(self::BASE."/{$id}/values/order", ['ids' => [$leather, $cotton]])
            ->assertStatus(422)
            ->assertJsonPath('code', 'attribute_value_order_invalid');

        $this->getJson(self::BASE."/{$id}/values")
            ->assertOk()
            ->assertJsonPath('data.attribute.name', 'Material')
            ->assertJsonPath('data.values.0.label', 'Leather')
            ->assertJsonPath('data.values.2.label', 'Organic Cotton');

        $other = $this->createAttribute('Color');
        $this->patchJson(self::BASE."/{$other}/values/{$cotton}", ['label' => 'Hijack'])->assertNotFound();

        $this->deleteJson(self::BASE."/{$id}/values/{$bangla}")->assertOk();
        $this->assertDatabaseMissing('attribute_options', ['id' => $bangla]);
    }

    public function test_values_created_in_admin_drive_product_variants_with_the_same_ids(): void
    {
        $this->actingAdmin();
        $color = $this->createAttribute('Color');
        $black = (int) $this->postJson(self::BASE."/{$color}/values", ['label' => 'Black'])->json('data.id');
        $blue = (int) $this->postJson(self::BASE."/{$color}/values", ['label' => 'Blue'])->json('data.id');

        $this->getJson(self::BASE.'?per_page=100')
            ->assertOk()
            ->assertJsonPath('data.0.options.0.id', $black)
            ->assertJsonPath('data.0.options.1.id', $blue);

        $product = $this->postJson('/api/v1/staff/catalog/products', [
            'name' => 'F1.2 Tee',
            'product_type' => 'variable',
            'currency_code' => 'BDT',
            'variants' => [
                ['sku' => 'F12-BLACK', 'name' => 'Black', 'price_amount_minor' => 90000, 'is_default' => true,
                    'attribute_values' => [['attribute_id' => $color, 'attribute_option_id' => $black]]],
                ['sku' => 'F12-BLUE', 'name' => 'Blue', 'price_amount_minor' => 90000,
                    'attribute_values' => [['attribute_id' => $color, 'attribute_option_id' => $blue]]],
            ],
        ])->assertCreated()->json('data.id');

        $blackVariant = ProductVariant::query()->where('sku', 'F12-BLACK')->firstOrFail();

        // Renaming the value keeps the variant's combination pointing at the same option row.
        $this->patchJson(self::BASE."/{$color}/values/{$black}", ['label' => 'Jet Black'])->assertOk();
        $edit = $this->getJson("/api/v1/staff/catalog/products/{$product}")->assertOk();
        $row = collect($edit->json('data.attribute_values'))->firstWhere('product_variant_id', $blackVariant->id);
        $this->assertSame($black, (int) $row['attribute_option_id']);

        // Referenced values cannot be deleted or dropped by the legacy bulk sync; they can be disabled.
        $this->deleteJson(self::BASE."/{$color}/values/{$black}")
            ->assertStatus(422)
            ->assertJsonPath('code', 'attribute_value_in_use');
        $this->patchJson(self::BASE."/{$color}", ['options' => [['value' => 'blue', 'label' => 'Blue']]])
            ->assertStatus(422)
            ->assertJsonPath('code', 'attribute_value_in_use');
        $this->patchJson(self::BASE."/{$color}/values/{$black}", ['is_active' => false])
            ->assertOk()
            ->assertJsonPath('data.is_active', false);

        $this->assertDatabaseHas('attribute_options', ['id' => $black, 'label' => 'Jet Black', 'is_active' => false]);
        $this->assertSame(1, ProductAttributeValue::query()->where('product_variant_id', $blackVariant->id)->where('attribute_option_id', $black)->count());

        $values = $this->getJson(self::BASE."/{$color}/values")->assertOk()->json('data.values');
        $this->assertSame(1, collect($values)->firstWhere('id', $black)['variants_count']);

        // Re-saving the variant with its (now inactive) option keeps the combination intact.
        $this->patchJson("/api/v1/staff/catalog/products/{$product}/variants/{$blackVariant->id}", [
            'price_amount_minor' => 95000,
            'attribute_values' => [['attribute_id' => $color, 'attribute_option_id' => $black]],
        ])->assertOk();
        $this->assertSame(1, ProductAttributeValue::query()->where('product_variant_id', $blackVariant->id)->where('attribute_option_id', $black)->count());

        $this->deleteJson(self::BASE."/{$color}")->assertStatus(422)->assertJsonPath('code', 'attribute_in_use');
    }

    public function test_value_endpoints_require_catalog_manage(): void
    {
        $attribute = Attribute::query()->create(['code' => 'fabric', 'name' => 'Fabric', 'type' => 'enum', 'is_active' => true]);
        $option = AttributeOption::query()->create(['attribute_id' => $attribute->id, 'value' => 'silk', 'label' => 'Silk', 'sort_order' => 0]);

        $this->getJson(self::BASE."/{$attribute->id}/values")->assertUnauthorized();

        Sanctum::actingAs(User::factory()->staff(StaffRole::Support)->create());
        $this->getJson(self::BASE."/{$attribute->id}/values")->assertForbidden();
        $this->postJson(self::BASE."/{$attribute->id}/values", ['label' => 'Denim'])->assertForbidden();
        $this->patchJson(self::BASE."/{$attribute->id}/values/{$option->id}", ['label' => 'Raw silk'])->assertForbidden();
        $this->putJson(self::BASE."/{$attribute->id}/values/order", ['ids' => [$option->id]])->assertForbidden();
        $this->deleteJson(self::BASE."/{$attribute->id}/values/{$option->id}")->assertForbidden();
        $this->postJson(self::BASE, ['name' => 'Pattern', 'type' => 'enum'])->assertForbidden();

        Sanctum::actingAs(User::factory()->create());
        $this->postJson(self::BASE."/{$attribute->id}/values", ['label' => 'Denim'])->assertForbidden();

        $this->assertDatabaseHas('attribute_options', ['id' => $option->id, 'label' => 'Silk']);
        $this->assertSame(1, AttributeOption::query()->where('attribute_id', $attribute->id)->count());
    }
}
