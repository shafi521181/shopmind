<?php

namespace App\Services\Ai\Support;

use App\Models\Product;
use App\Models\ProductVariant;
use App\Support\StockStatus;
use Illuminate\Support\Collection;

/**
 * MySQL is authoritative. Never trust LLM-invented product IDs or prices.
 */
class CatalogGrounding
{
    /**
     * @param  list<int|string>  $productIds
     * @return Collection<int, Product>
     */
    public function publishedByIds(array $productIds): Collection
    {
        $ids = collect($productIds)->map(fn ($id) => (int) $id)->filter(fn ($id) => $id > 0)->unique()->values();
        if ($ids->isEmpty()) {
            return collect();
        }

        return Product::query()
            ->published()
            ->whereIn('id', $ids->all())
            ->with([
                'brand:id,name,slug',
                'category:id,name,slug',
                'media' => fn ($q) => $q->orderByDesc('is_primary')->orderBy('sort_order'),
                'variants' => fn ($q) => $q->where('status', 'active'),
                'variants.inventoryBalances',
                'specifications',
                'attributeValues.attribute',
                'attributeValues.option',
            ])
            ->get()
            ->sortBy(fn (Product $p) => array_search($p->id, $ids->all(), true))
            ->values();
    }

    /**
     * Safe public card. Prices and availability come from MySQL rows already loaded.
     * Sellable quantity is not exposed; only the same stock status the storefront uses.
     *
     * @param  array{color?: string|null, size?: string|null}  $variantMatch
     * @return array<string, mixed>
     */
    public function toPublicCard(Product $product, array $variantMatch = []): array
    {
        $variant = $product->defaultVariant();
        $variants = $product->relationLoaded('variants') ? $product->variants : collect();
        $available = 0;
        $image = $this->primaryImage($product);
        $variantCards = [];
        foreach ($variants as $row) {
            /** @var ProductVariant $row */
            $qty = $row->relationLoaded('inventoryBalances') ? StockStatus::variantAvailable($row) : 0;
            $available += $qty;
            $variantCards[] = [
                'id' => $row->id,
                'sku' => $row->sku,
                'name' => $row->name,
                'price_amount_minor' => (int) $row->price_amount_minor,
                'currency_code' => $row->currency_code ?? $product->currency_code ?? 'BDT',
                'availability' => StockStatus::forQuantity($qty, $product->low_stock_threshold ?? null),
                'is_default' => (bool) $row->is_default,
                'matches_request' => $this->variantMatches($row, $variantMatch),
            ];
        }

        return [
            'id' => $product->id,
            'name' => $product->name,
            'title' => $product->name,
            'slug' => $product->slug,
            'summary' => $product->summary,
            'brand' => $product->brand?->only(['id', 'name', 'slug']),
            'category' => $product->category?->only(['id', 'name', 'slug']),
            'price_amount_minor' => $price = $variant?->price_amount_minor ?? $product->default_price_amount_minor,
            'compare_at_amount_minor' => $this->compareAt($variant, $price),
            'currency_code' => $variant?->currency_code ?? $product->currency_code ?? 'BDT',
            'availability' => StockStatus::forQuantity($available, $product->low_stock_threshold ?? null),
            'image_url' => $image['url'],
            'image_alt' => $image['alt'],
            'variants' => $variantCards,
            'source' => 'mysql_catalog',
            'availability_note' => 'Availability is the catalog stock status from inventory balances. Checkout remains the sellable-quantity check.',
        ];
    }

    /**
     * @return array{url: string|null, alt: string|null}
     */
    private function primaryImage(Product $product): array
    {
        if (! $product->relationLoaded('media')) {
            return ['url' => null, 'alt' => null];
        }

        $media = $product->media->first(fn ($row) => ($row->kind ?? 'image') !== 'video' && $row->is_primary)
            ?? $product->media->first(fn ($row) => ($row->kind ?? 'image') !== 'video');

        return [
            'url' => $media?->url(),
            'alt' => $media?->alt_text,
        ];
    }

    private function compareAt(?ProductVariant $variant, mixed $price): ?int
    {
        $compare = $variant?->compare_at_amount_minor;
        if (! is_numeric($compare) || ! is_numeric($price)) {
            return null;
        }

        return (int) $compare > (int) $price ? (int) $compare : null;
    }

    /**
     * @param  array{color?: string|null, size?: string|null}  $match
     */
    private function variantMatches(ProductVariant $variant, array $match): bool
    {
        $color = isset($match['color']) ? mb_strtolower((string) $match['color']) : '';
        $size = isset($match['size']) ? mb_strtolower((string) $match['size']) : '';
        if ($color === '' && $size === '') {
            return false;
        }

        $haystack = mb_strtolower(trim($variant->name.' '.$variant->sku));
        if ($color !== '' && ! str_contains($haystack, $color)) {
            return false;
        }
        if ($size !== '' && ! preg_match('/(^|[^a-z0-9])'.preg_quote($size, '/').'([^a-z0-9]|$)/', $haystack)) {
            return false;
        }

        return true;
    }

    /**
     * @param  Collection<int, Product>  $products
     * @return list<array<string, mixed>>
     */
    public function cards(Collection $products): array
    {
        return $products->map(fn (Product $p) => $this->toPublicCard($p))->all();
    }
}
