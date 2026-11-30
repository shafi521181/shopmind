<?php

namespace App\Services\Pos;

use App\Enums\ProductStatus;
use App\Enums\VariantStatus;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use App\Models\ProductMedia;
use App\Models\ProductVariant;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;

/**
 * Read-only, paginated catalog view for the register. Stock is read from the
 * register warehouse balances — never from catalog fields.
 */
class PosCatalogService
{
    /**
     * @param  array{q?: string|null, category_id?: int|null, brand_id?: int|null, page?: int, per_page?: int}  $filters
     */
    public function search(array $filters, ?int $warehouseId): LengthAwarePaginator
    {
        $perPage = max(1, min(48, (int) ($filters['per_page'] ?? config('shopmind.pos.search_per_page', 24))));
        $term = trim((string) ($filters['q'] ?? ''));

        $query = Product::query()
            ->where('status', ProductStatus::Published)
            ->whereHas('variants', fn (Builder $v) => $v->where('status', VariantStatus::Active))
            ->with([
                'brand:id,name',
                'category:id,name',
                'media' => fn ($m) => $m->where('kind', 'image')->orderByDesc('is_primary')->orderBy('sort_order'),
                'variants' => fn ($v) => $v->where('status', VariantStatus::Active)->orderByDesc('is_default')->orderBy('id'),
                'variants.inventoryBalances' => fn ($b) => $warehouseId
                    ? $b->where('warehouse_id', $warehouseId)->whereNull('warehouse_bin_id')
                    : $b->whereRaw('1 = 0'),
            ]);

        if ($term !== '') {
            $like = '%'.str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $term).'%';
            $query->where(function (Builder $q) use ($term, $like) {
                $q->where('name', 'like', $like)
                    ->orWhereHas('variants', fn (Builder $v) => $v->where('sku', 'like', $like)->orWhere('barcode', $term))
                    ->orWhereHas('brand', fn (Builder $b) => $b->where('name', 'like', $like))
                    ->orWhereHas('category', fn (Builder $c) => $c->where('name', 'like', $like));
            });
        }

        if (! empty($filters['category_id'])) {
            $ids = $this->categoryWithDescendants((int) $filters['category_id']);
            $query->where(function (Builder $q) use ($ids) {
                $q->whereIn('category_id', $ids)
                    ->orWhereHas('additionalCategories', fn (Builder $c) => $c->whereIn('categories.id', $ids));
            });
        }
        if (! empty($filters['brand_id'])) {
            $query->where('brand_id', (int) $filters['brand_id']);
        }

        $paginator = $query->orderBy('name')->paginate($perPage);
        $paginator->setCollection($paginator->getCollection()->map(fn (Product $p) => $this->presentCard($p)));

        return $paginator;
    }

    /**
     * @return array<string, mixed>
     */
    public function presentCard(Product $product): array
    {
        $variants = $product->variants;
        $prices = $variants->pluck('price_amount_minor')->map(fn ($p) => (int) $p);
        $available = $variants->sum(fn (ProductVariant $v) => $this->availableFromLoaded($v));
        $single = $variants->count() === 1 ? $variants->first() : null;

        return [
            'id' => $product->id,
            'name' => $product->name,
            'brand' => $product->brand ? ['id' => $product->brand->id, 'name' => $product->brand->name] : null,
            'category' => $product->category ? ['id' => $product->category->id, 'name' => $product->category->name] : null,
            'image_url' => $this->mediaUrl($product->media->first()),
            'variant_count' => $variants->count(),
            'has_variants' => $variants->count() > 1,
            'default_variant_id' => $single?->id,
            'sku' => $single?->sku,
            'price_min_amount_minor' => (int) ($prices->min() ?? 0),
            'price_max_amount_minor' => (int) ($prices->max() ?? 0),
            'compare_at_amount_minor' => $single?->compare_at_amount_minor !== null ? (int) $single->compare_at_amount_minor : null,
            'available' => (int) $available,
            'in_stock' => $available > 0,
        ];
    }

    /**
     * Variant selector payload: every active variant with attributes, live price
     * and register stock, plus the attribute axes for the picker.
     *
     * @return array<string, mixed>
     */
    public function productDetail(Product $product, ?int $warehouseId): array
    {
        $product->load([
            'brand:id,name',
            'category:id,name',
            'media' => fn ($m) => $m->where('kind', 'image')->orderByDesc('is_primary')->orderBy('sort_order'),
            'variants' => fn ($v) => $v->where('status', VariantStatus::Active)->orderByDesc('is_default')->orderBy('id'),
            'variants.attributeValues.attribute',
            'variants.attributeValues.option',
            'variants.inventoryBalances' => fn ($b) => $warehouseId
                ? $b->where('warehouse_id', $warehouseId)->whereNull('warehouse_bin_id')
                : $b->whereRaw('1 = 0'),
        ]);

        $productImage = $this->mediaUrl($product->media->first());
        $variantImages = $product->media->whereNotNull('product_variant_id')->groupBy('product_variant_id');

        $axes = [];
        $variants = $product->variants->map(function (ProductVariant $v) use (&$axes, $productImage, $variantImages) {
            $attributes = $this->variantAttributes($v);
            foreach ($attributes as $a) {
                $key = (string) $a['attribute_id'];
                $axes[$key] ??= [
                    'attribute_id' => $a['attribute_id'],
                    'code' => $a['code'],
                    'name' => $a['name'],
                    'sort_order' => $a['attribute_sort'],
                    'options' => [],
                ];
                $axes[$key]['options'][$a['value_key']] ??= [
                    'value_key' => $a['value_key'],
                    'label' => $a['label'],
                    'sort_order' => $a['option_sort'],
                ];
            }
            /** @var Collection<int, ProductMedia>|null $own */
            $own = $variantImages->get($v->id);

            return [
                'id' => $v->id,
                'sku' => $v->sku,
                'barcode' => $v->barcode,
                'name' => $v->name,
                'label' => $this->labelFromAttributes($attributes, $v),
                'price_amount_minor' => (int) $v->price_amount_minor,
                'compare_at_amount_minor' => $v->compare_at_amount_minor !== null ? (int) $v->compare_at_amount_minor : null,
                'available' => $this->availableFromLoaded($v),
                'image_url' => $this->mediaUrl($own?->first()) ?? $productImage,
                'attributes' => array_map(fn ($a) => [
                    'attribute_id' => $a['attribute_id'],
                    'name' => $a['name'],
                    'value_key' => $a['value_key'],
                    'label' => $a['label'],
                ], $attributes),
            ];
        })->values()->all();

        $axes = collect($axes)
            ->sortBy('sort_order')
            ->map(function ($axis) {
                $axis['options'] = collect($axis['options'])->sortBy('sort_order')->values()->map(fn ($o) => [
                    'value_key' => $o['value_key'],
                    'label' => $o['label'],
                ])->all();
                unset($axis['sort_order']);

                return $axis;
            })
            ->values()
            ->all();

        return [
            'id' => $product->id,
            'name' => $product->name,
            'brand' => $product->brand ? ['id' => $product->brand->id, 'name' => $product->brand->name] : null,
            'category' => $product->category ? ['id' => $product->category->id, 'name' => $product->category->name] : null,
            'image_url' => $productImage,
            'axes' => $axes,
            'variants' => $variants,
        ];
    }

    /**
     * @return array{categories: list<array{id: int, name: string, parent_id: int|null}>, brands: list<array{id: int, name: string}>}
     */
    public function filters(): array
    {
        return [
            'categories' => Category::query()->active()->orderBy('sort_order')->orderBy('name')
                ->get(['id', 'name', 'parent_id'])
                ->map(fn (Category $c) => ['id' => $c->id, 'name' => $c->name, 'parent_id' => $c->parent_id])
                ->all(),
            'brands' => Brand::query()->active()->orderBy('name')
                ->get(['id', 'name'])
                ->map(fn (Brand $b) => ['id' => $b->id, 'name' => $b->name])
                ->all(),
        ];
    }

    /**
     * Human label such as "Color: Black · Size: M" for receipts and cart lines.
     */
    public function variantLabel(ProductVariant $variant): ?string
    {
        $variant->loadMissing(['attributeValues.attribute', 'attributeValues.option']);
        $label = $this->labelFromAttributes($this->variantAttributes($variant), $variant);

        return $label;
    }

    public function primaryImageFor(ProductVariant $variant): ?string
    {
        $own = ProductMedia::query()->where('product_variant_id', $variant->id)->where('kind', 'image')
            ->orderByDesc('is_primary')->orderBy('sort_order')->first();
        if ($own) {
            return $this->mediaUrl($own);
        }
        $productMedia = ProductMedia::query()->where('product_id', $variant->product_id)->where('kind', 'image')
            ->orderByDesc('is_primary')->orderBy('sort_order')->first();

        return $this->mediaUrl($productMedia);
    }

    public function mediaUrl(?ProductMedia $media): ?string
    {
        if ($media === null || $media->path === null || $media->path === '') {
            return null;
        }
        if (preg_match('#^https?://#i', $media->path) === 1) {
            return $media->path;
        }

        return $media->url();
    }

    /**
     * @return list<array{attribute_id: int, code: string, name: string, attribute_sort: int, value_key: string, label: string, option_sort: int}>
     */
    private function variantAttributes(ProductVariant $variant): array
    {
        $out = [];
        foreach ($variant->attributeValues as $pav) {
            $attribute = $pav->attribute;
            if ($attribute === null) {
                continue;
            }
            $option = $pav->option;
            $label = $option?->label ?: ($option?->value ?: (string) ($pav->value_text ?? ''));
            if ($label === '') {
                continue;
            }
            $out[] = [
                'attribute_id' => (int) $attribute->id,
                'code' => (string) $attribute->code,
                'name' => (string) $attribute->name,
                'attribute_sort' => (int) ($attribute->sort_order ?? 0),
                'value_key' => $option ? 'o'.$option->id : 't'.md5(mb_strtolower($label)),
                'label' => (string) $label,
                'option_sort' => (int) ($option?->sort_order ?? 0),
            ];
        }
        usort($out, fn ($a, $b) => $a['attribute_sort'] <=> $b['attribute_sort']);

        return $out;
    }

    /**
     * @param  list<array<string, mixed>>  $attributes
     */
    private function labelFromAttributes(array $attributes, ProductVariant $variant): ?string
    {
        if ($attributes !== []) {
            return implode(' · ', array_map(fn ($a) => $a['name'].': '.$a['label'], $attributes));
        }
        $name = trim((string) $variant->name);

        return $name !== '' && strcasecmp($name, 'Default') !== 0 ? $name : null;
    }

    private function availableFromLoaded(ProductVariant $variant): int
    {
        return (int) $variant->inventoryBalances->sum(fn ($b) => $b->available());
    }

    /**
     * @return list<int>
     */
    private function categoryWithDescendants(int $rootId): array
    {
        $all = Category::query()->get(['id', 'parent_id']);
        $ids = [$rootId];
        $frontier = [$rootId];
        while ($frontier !== []) {
            $children = $all->whereIn('parent_id', $frontier)->pluck('id')->map(fn ($id) => (int) $id)->all();
            $children = array_values(array_diff($children, $ids));
            $ids = array_merge($ids, $children);
            $frontier = $children;
        }

        return $ids;
    }
}
