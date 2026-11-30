<?php

namespace App\Services\Catalog;

use App\Enums\ProductStatus;
use App\Enums\VariantStatus;
use App\Exceptions\DomainException;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductAttributeValue;
use App\Models\ProductRelation;
use App\Models\ProductSpecification;
use App\Models\ProductVariant;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use App\Support\RichTextSanitizer;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class ProductCatalogService
{
    public function __construct(
        private readonly AuditLogger $audit,
        private readonly ProductPublicationService $publication,
    ) {}

    /**
     * @param  array<string, mixed>  $data
     */
    public function create(array $data, ?User $actor = null, ?string $ip = null, ?string $correlationId = null): Product
    {
        return DB::transaction(function () use ($data, $actor, $ip, $correlationId) {
            $variants = $data['variants'] ?? [];
            $specifications = $data['specifications'] ?? null;
            $attributeValues = $data['attribute_values'] ?? null;
            $additionalCategoryIds = $data['additional_category_ids'] ?? null;
            $relations = $data['relations'] ?? null;
            unset(
                $data['variants'],
                $data['specifications'],
                $data['attribute_values'],
                $data['additional_category_ids'],
                $data['relations'],
            );

            $data['slug'] = $this->uniqueSlug(($data['slug'] ?? null) ?: Str::slug($data['name']));
            $data['status'] = ProductStatus::Draft;
            $data['published_at'] = null;
            $data = $this->normalizeContent($data);

            $product = Product::query()->create($data);

            $hasExplicitDefault = collect($variants)->contains(fn ($v) => ($v['is_default'] ?? false) === true);
            foreach ($variants as $index => $variantData) {
                $this->createVariant($product, $variantData, $index === 0 && ! $hasExplicitDefault);
            }

            if (is_array($specifications)) {
                $this->syncSpecifications($product, $specifications);
            }
            if (is_array($attributeValues)) {
                $this->syncAttributeValues($product, $attributeValues);
            }
            if (is_array($additionalCategoryIds)) {
                $this->syncAdditionalCategories($product, $additionalCategoryIds);
            }
            if (is_array($relations)) {
                $this->syncRelations($product, $relations);
            }

            $this->publication->syncDefaultPrice($product->fresh(['variants']));

            $this->audit->record(
                action: 'catalog.product.created',
                subject: $product,
                before: null,
                after: ['id' => $product->id, 'slug' => $product->slug, 'status' => ProductStatus::Draft->value],
                actor: $actor,
                ipAddress: $ip,
                correlationId: $correlationId,
            );

            return $product->fresh([
                'variants', 'brand', 'category', 'additionalCategories', 'media',
                'specifications', 'attributeValues', 'relations.relatedProduct',
            ]);
        });
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function update(Product $product, array $data, ?User $actor = null, ?string $ip = null, ?string $correlationId = null): Product
    {
        return DB::transaction(function () use ($product, $data, $actor, $ip, $correlationId) {
            $before = $product->only([
                'name', 'slug', 'summary', 'description', 'brand_id', 'category_id',
                'seo_title', 'seo_description', 'seo_keywords', 'is_featured', 'status',
                'product_type', 'visibility', 'tax_class', 'shipping_class',
                'package_weight_grams', 'length_mm', 'width_mm', 'height_mm',
                'is_fragile', 'warranty_months', 'warranty_text', 'canonical_url',
                'og_image_path', 'search_visibility', 'low_stock_threshold',
                'ai_recommendation_eligible', 'ai_content_status',
            ]);

            $specifications = $data['specifications'] ?? null;
            $attributeValues = $data['attribute_values'] ?? null;
            $additionalCategoryIds = $data['additional_category_ids'] ?? null;
            $relations = $data['relations'] ?? null;
            unset(
                $data['status'],
                $data['published_at'],
                $data['variants'],
                $data['specifications'],
                $data['attribute_values'],
                $data['additional_category_ids'],
                $data['relations'],
            );

            if (isset($data['slug'])) {
                $data['slug'] = $this->uniqueSlug($data['slug'], $product->id);
            }
            $data = $this->normalizeContent($data);

            $product->fill($data)->save();

            if (is_array($specifications)) {
                $this->syncSpecifications($product, $specifications);
            }
            if (is_array($attributeValues)) {
                $this->syncAttributeValues($product, $attributeValues);
            }
            if (is_array($additionalCategoryIds)) {
                $this->syncAdditionalCategories($product, $additionalCategoryIds);
            }
            if (is_array($relations)) {
                $this->syncRelations($product, $relations);
            }

            $this->audit->record(
                action: 'catalog.product.updated',
                subject: $product,
                before: $before,
                after: $product->only(array_keys($before)),
                actor: $actor,
                ipAddress: $ip,
                correlationId: $correlationId,
            );

            return $product->fresh([
                'variants', 'brand', 'category', 'additionalCategories', 'media',
                'specifications', 'attributeValues', 'relations.relatedProduct',
            ]);
        });
    }

    public function delete(Product $product, ?User $actor = null, ?string $ip = null, ?string $correlationId = null): void
    {
        DB::transaction(function () use ($product, $actor, $ip, $correlationId) {
            $before = ['id' => $product->id, 'slug' => $product->slug, 'status' => $product->status];
            $product->delete();

            $this->audit->record(
                action: 'catalog.product.deleted',
                subject: $product,
                before: $before,
                after: null,
                actor: $actor,
                ipAddress: $ip,
                correlationId: $correlationId,
            );
        });
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function createVariant(Product $product, array $data, bool $forceDefault = false): ProductVariant
    {
        return DB::transaction(fn () => $this->createVariantRow($product, $data, $forceDefault));
    }

    /**
     * @param  array<string, mixed>  $data
     */
    private function createVariantRow(Product $product, array $data, bool $forceDefault): ProductVariant
    {
        $sku = strtoupper(trim($data['sku']));
        if (ProductVariant::withTrashed()->where('sku', $sku)->exists()) {
            throw new DomainException("SKU {$sku} is already in use.", 422, 'sku_taken');
        }

        if ($forceDefault || ($data['is_default'] ?? false)) {
            $product->variants()->update(['is_default' => false]);
            $data['is_default'] = true;
        }

        $variant = $product->variants()->create([
            'sku' => $sku,
            'barcode' => $data['barcode'] ?? null,
            'name' => $data['name'],
            'status' => $data['status'] ?? VariantStatus::Active->value,
            'currency_code' => $data['currency_code'] ?? $product->currency_code ?? 'BDT',
            'price_amount_minor' => (int) $data['price_amount_minor'],
            'compare_at_amount_minor' => isset($data['compare_at_amount_minor']) ? (int) $data['compare_at_amount_minor'] : null,
            'cost_amount_minor' => isset($data['cost_amount_minor']) ? (int) $data['cost_amount_minor'] : null,
            'sale_starts_at' => $data['sale_starts_at'] ?? null,
            'sale_ends_at' => $data['sale_ends_at'] ?? null,
            'weight_grams' => $data['weight_grams'] ?? null,
            'package_weight_grams' => $data['package_weight_grams'] ?? null,
            'length_mm' => $data['length_mm'] ?? null,
            'width_mm' => $data['width_mm'] ?? null,
            'height_mm' => $data['height_mm'] ?? null,
            'is_default' => (bool) ($data['is_default'] ?? false),
        ]);

        if (is_array($data['attribute_values'] ?? null)) {
            $this->syncVariantAttributeValues($variant, $data['attribute_values']);
        }

        $this->publication->syncDefaultPrice($product->fresh(['variants']));

        return $variant;
    }

    /**
     * Replace the option values that define one variant (e.g. Color=Red, Size=M).
     * Rejects option sets already used by another variant of the same product.
     *
     * @param  list<array{attribute_id: int, attribute_option_id?: int|null, value_text?: string|null}>  $values
     */
    public function syncVariantAttributeValues(ProductVariant $variant, array $values): void
    {
        $rows = collect($values)
            ->filter(fn ($v) => ! empty($v['attribute_id']) && (! empty($v['attribute_option_id']) || trim((string) ($v['value_text'] ?? '')) !== ''))
            ->map(fn ($v) => [
                'attribute_id' => (int) $v['attribute_id'],
                'attribute_option_id' => isset($v['attribute_option_id']) ? (int) $v['attribute_option_id'] : null,
                'value_text' => isset($v['value_text']) && $v['value_text'] !== '' ? trim((string) $v['value_text']) : null,
            ])
            ->values();

        if ($rows->pluck('attribute_id')->unique()->count() !== $rows->count()) {
            throw new DomainException('A variant can hold only one value per attribute.', 422, 'duplicate_variant_attribute');
        }

        foreach ($rows as $row) {
            if ($row['attribute_option_id'] !== null) {
                $belongs = \App\Models\AttributeOption::query()
                    ->whereKey($row['attribute_option_id'])
                    ->where('attribute_id', $row['attribute_id'])
                    ->exists();
                if (! $belongs) {
                    throw new DomainException('Attribute option does not belong to the selected attribute.', 422, 'invalid_attribute_option');
                }
            }
        }

        if ($rows->isNotEmpty()) {
            $signature = $this->combinationSignature($rows->all());
            $siblings = ProductAttributeValue::query()
                ->where('product_id', $variant->product_id)
                ->whereNotNull('product_variant_id')
                ->where('product_variant_id', '!=', $variant->id)
                ->whereHas('variant')
                ->get()
                ->groupBy('product_variant_id');
            foreach ($siblings as $siblingRows) {
                $sig = $this->combinationSignature($siblingRows->map(fn ($r) => [
                    'attribute_id' => (int) $r->attribute_id,
                    'attribute_option_id' => $r->attribute_option_id !== null ? (int) $r->attribute_option_id : null,
                    'value_text' => $r->value_text,
                ])->all());
                if ($sig === $signature) {
                    throw new DomainException('Another variant already uses this option combination.', 422, 'duplicate_variant_combination');
                }
            }
        }

        ProductAttributeValue::query()->where('product_variant_id', $variant->id)->delete();
        foreach ($rows as $row) {
            ProductAttributeValue::query()->create([
                'product_id' => $variant->product_id,
                'product_variant_id' => $variant->id,
                ...$row,
            ]);
        }
    }

    /**
     * @param  list<array{attribute_id: int, attribute_option_id: int|null, value_text: string|null}>  $rows
     */
    private function combinationSignature(array $rows): string
    {
        return collect($rows)
            ->map(fn ($r) => $r['attribute_id'].':'.($r['attribute_option_id'] ?? 't:'.mb_strtolower((string) $r['value_text'])))
            ->sort()
            ->implode('|');
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function normalizeContent(array $data): array
    {
        if (array_key_exists('description', $data)) {
            $data['description'] = RichTextSanitizer::sanitize($data['description']);
        }
        if (array_key_exists('tags', $data) && is_array($data['tags'])) {
            $data['tags'] = collect($data['tags'])
                ->map(fn ($t) => trim((string) $t))
                ->filter()
                ->unique(fn ($t) => mb_strtolower($t))
                ->values()
                ->all();
        }

        return $data;
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function updateVariant(ProductVariant $variant, array $data, ?User $actor = null, ?string $ip = null, ?string $correlationId = null): ProductVariant
    {
        return DB::transaction(function () use ($variant, $data, $actor, $ip, $correlationId) {
            $before = $variant->only([
                'sku', 'name', 'status', 'price_amount_minor', 'compare_at_amount_minor',
                'cost_amount_minor', 'is_default', 'weight_grams',
            ]);

            if (isset($data['sku'])) {
                $sku = strtoupper(trim($data['sku']));
                $taken = ProductVariant::withTrashed()
                    ->where('sku', $sku)
                    ->where('id', '!=', $variant->id)
                    ->exists();
                if ($taken) {
                    throw new DomainException("SKU {$sku} is already in use.", 422, 'sku_taken');
                }
                $data['sku'] = $sku;
            }

            if (($data['is_default'] ?? false) === true) {
                $variant->product->variants()->where('id', '!=', $variant->id)->update(['is_default' => false]);
            }

            $attributeValues = $data['attribute_values'] ?? null;
            unset($data['attribute_values']);
            if (is_array($attributeValues)) {
                $this->syncVariantAttributeValues($variant, $attributeValues);
            }

            $variant->fill($data)->save();
            $this->publication->syncDefaultPrice($variant->product->fresh(['variants']));

            $this->audit->record(
                action: 'catalog.variant.updated',
                subject: $variant,
                before: $before,
                after: $variant->only(array_keys($before)),
                actor: $actor,
                ipAddress: $ip,
                correlationId: $correlationId,
            );

            return $variant->fresh();
        });
    }

    public function deleteVariant(ProductVariant $variant, ?User $actor = null, ?string $ip = null, ?string $correlationId = null): void
    {
        DB::transaction(function () use ($variant, $actor, $ip, $correlationId) {
            if (OrderItem::query()->where('product_variant_id', $variant->id)->exists()) {
                throw new DomainException(
                    'This variant is referenced by historical orders and cannot be deleted. Mark it discontinued instead.',
                    422,
                    'variant_in_orders',
                );
            }

            $product = $variant->product;
            $wasDefault = $variant->is_default;
            $before = ['id' => $variant->id, 'sku' => $variant->sku];
            $variant->delete();

            if ($wasDefault) {
                $next = $product->variants()->first();
                if ($next) {
                    $next->update(['is_default' => true]);
                }
            }

            $this->publication->syncDefaultPrice($product->fresh(['variants']));

            $this->audit->record(
                action: 'catalog.variant.deleted',
                subject: $variant,
                before: $before,
                after: null,
                actor: $actor,
                ipAddress: $ip,
                correlationId: $correlationId,
            );
        });
    }

    /**
     * @param  list<array{group_name?: string|null, label: string, value: string, sort_order?: int}>  $specs
     */
    public function syncSpecifications(Product $product, array $specs): Product
    {
        return DB::transaction(function () use ($product, $specs) {
            $product->specifications()->delete();
            foreach ($specs as $index => $spec) {
                ProductSpecification::query()->create([
                    'product_id' => $product->id,
                    'group_name' => $spec['group_name'] ?? null,
                    'label' => $spec['label'],
                    'value' => $spec['value'],
                    'sort_order' => $spec['sort_order'] ?? $index,
                ]);
            }

            return $product->fresh(['specifications']);
        });
    }

    /**
     * @param  list<array{attribute_id: int, product_variant_id?: int|null, attribute_option_id?: int|null, value_text?: string|null}>  $values
     */
    public function syncAttributeValues(Product $product, array $values): Product
    {
        return DB::transaction(function () use ($product, $values) {
            // Product-level rows are always replaced; variant-defining rows only for variants named in the payload,
            // so a product-level save never wipes variant option combinations.
            $variantIds = collect($values)->pluck('product_variant_id')->filter()->map(fn ($id) => (int) $id)->unique()->values();
            if ($variantIds->isNotEmpty()) {
                $owned = $product->variants()->whereIn('id', $variantIds)->count();
                if ($owned !== $variantIds->count()) {
                    throw new DomainException('One or more variants do not belong to this product.', 422, 'invalid_variant');
                }
            }
            $product->attributeValues()
                ->where(function ($q) use ($variantIds): void {
                    $q->whereNull('product_variant_id');
                    if ($variantIds->isNotEmpty()) {
                        $q->orWhereIn('product_variant_id', $variantIds->all());
                    }
                })
                ->delete();
            foreach ($values as $row) {
                ProductAttributeValue::query()->create([
                    'product_id' => $product->id,
                    'product_variant_id' => $row['product_variant_id'] ?? null,
                    'attribute_id' => $row['attribute_id'],
                    'attribute_option_id' => $row['attribute_option_id'] ?? null,
                    'value_text' => $row['value_text'] ?? null,
                ]);
            }

            return $product->fresh(['attributeValues']);
        });
    }

    /**
     * @param  list<int>  $categoryIds
     */
    public function syncAdditionalCategories(Product $product, array $categoryIds): Product
    {
        $ids = collect($categoryIds)
            ->map(fn ($id) => (int) $id)
            ->filter(fn ($id) => $id > 0 && $id !== (int) $product->category_id)
            ->unique()
            ->values();

        $sync = [];
        foreach ($ids as $index => $id) {
            $sync[$id] = ['sort_order' => $index];
        }
        $product->additionalCategories()->sync($sync);

        return $product->fresh(['additionalCategories']);
    }

    /**
     * @param  list<array{related_product_id: int, relation_type: string, sort_order?: int}>  $relations
     */
    public function syncRelations(Product $product, array $relations): Product
    {
        return DB::transaction(function () use ($product, $relations) {
            $product->relations()->delete();
            foreach ($relations as $index => $row) {
                $relatedId = (int) $row['related_product_id'];
                if ($relatedId === (int) $product->id) {
                    throw new DomainException('A product cannot relate to itself.', 422, 'self_relation');
                }
                ProductRelation::query()->create([
                    'product_id' => $product->id,
                    'related_product_id' => $relatedId,
                    'relation_type' => $row['relation_type'],
                    'sort_order' => $row['sort_order'] ?? $index,
                ]);
            }

            return $product->fresh(['relations.relatedProduct']);
        });
    }

    public function duplicate(Product $product, ?User $actor = null, ?string $ip = null, ?string $correlationId = null): Product
    {
        return DB::transaction(function () use ($product, $actor, $ip, $correlationId) {
            $product->load([
                'variants', 'specifications', 'attributeValues', 'media',
                'additionalCategories', 'relations',
            ]);

            $copy = $product->replicate([
                'slug', 'status', 'published_at', 'default_price_amount_minor',
                'ai_description_draft', 'ai_seo_draft', 'ai_content_status',
            ]);
            $copy->name = $product->name.' (Copy)';
            $copy->slug = $this->uniqueSlug($product->slug.'-copy');
            $copy->status = ProductStatus::Draft;
            $copy->published_at = null;
            $copy->ai_content_status = 'none';
            $copy->ai_description_draft = null;
            $copy->ai_seo_draft = null;
            $copy->save();

            foreach ($product->variants as $index => $variant) {
                $variantCopy = $variant->replicate(['sku', 'barcode']);
                $variantCopy->product_id = $copy->id;
                $variantCopy->sku = $this->uniqueSku($variant->sku.'-COPY');
                $variantCopy->barcode = null;
                $variantCopy->save();
            }

            $this->syncSpecifications(
                $copy,
                $product->specifications->map(fn ($s) => [
                    'group_name' => $s->group_name,
                    'label' => $s->label,
                    'value' => $s->value,
                    'sort_order' => $s->sort_order,
                ])->all(),
            );

            $this->syncAdditionalCategories(
                $copy,
                $product->additionalCategories->pluck('id')->all(),
            );

            $this->syncRelations(
                $copy,
                $product->relations->map(fn ($r) => [
                    'related_product_id' => $r->related_product_id,
                    'relation_type' => $r->relation_type,
                    'sort_order' => $r->sort_order,
                ])->all(),
            );

            $this->publication->syncDefaultPrice($copy->fresh(['variants']));

            $this->audit->record(
                action: 'catalog.product.duplicated',
                subject: $copy,
                before: ['source_product_id' => $product->id],
                after: ['id' => $copy->id, 'slug' => $copy->slug],
                actor: $actor,
                ipAddress: $ip,
                correlationId: $correlationId,
            );

            return $copy->fresh([
                'variants', 'brand', 'category', 'additionalCategories', 'media',
                'specifications', 'attributeValues', 'relations.relatedProduct',
            ]);
        });
    }

    private function uniqueSku(string $sku): string
    {
        $base = strtoupper(trim($sku));
        $candidate = $base;
        $i = 1;
        while (ProductVariant::withTrashed()->where('sku', $candidate)->exists()) {
            $candidate = $base.'-'.$i;
            $i++;
        }

        return $candidate;
    }

    private function uniqueSlug(string $slug, ?int $ignoreId = null): string
    {
        $base = Str::slug($slug);
        $candidate = $base;
        $i = 1;
        while (
            Product::withTrashed()
                ->where('slug', $candidate)
                ->when($ignoreId, fn ($q) => $q->where('id', '!=', $ignoreId))
                ->exists()
        ) {
            $candidate = $base.'-'.$i;
            $i++;
        }

        return $candidate;
    }
}
