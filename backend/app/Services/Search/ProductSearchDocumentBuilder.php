<?php

namespace App\Services\Search;

use App\Enums\VariantStatus;
use App\Models\Product;

class ProductSearchDocumentBuilder
{
    public function __construct(private readonly SearchTextNormalizer $normalizer) {}

    public function eligible(Product $product): bool
    {
        if (! $product->isPubliclyVisible()) {
            return false;
        }

        if ($product->search_visibility === false) {
            return false;
        }

        $product->loadMissing('category', 'brand');
        if ($product->category !== null && $product->category->is_active === false) {
            return false;
        }
        if ($product->brand !== null && $product->brand->is_active === false) {
            return false;
        }

        return true;
    }

    /**
     * @return array{title: string, normalized_title: string, searchable_text: string, content_hash: string}
     */
    public function build(Product $product): array
    {
        $product->loadMissing([
            'brand',
            'category.parent',
            'additionalCategories',
            'variants',
            'attributeValues.attribute',
            'attributeValues.option',
        ]);

        $categories = [];
        if ($product->category) {
            if ($product->category->parent) {
                $categories[] = $product->category->parent->name;
            }
            $categories[] = $product->category->name;
        }
        foreach ($product->additionalCategories as $category) {
            $categories[] = $category->name;
        }

        $variants = [];
        $skus = [];
        foreach ($product->variants as $variant) {
            if ($variant->status !== VariantStatus::Active || $variant->deleted_at !== null) {
                continue;
            }
            if ($variant->name) {
                $variants[] = $variant->name;
            }
            if ($variant->sku) {
                $skus[] = $variant->sku;
            }
        }

        $attributes = [];
        foreach ($product->attributeValues as $value) {
            $label = $value->option?->label ?? $value->option?->value ?? $value->value_text ?? null;
            $name = $value->attribute?->name;
            if ($label) {
                $attributes[] = trim(($name ? $name.' ' : '').$label);
            }
        }

        $parts = array_filter([
            $product->name,
            $product->summary,
            $product->description,
            $product->brand?->name,
            implode(' ', $categories),
            implode(' ', $attributes),
            implode(' ', $variants),
            implode(' ', $skus),
        ], fn ($part) => is_string($part) && trim($part) !== '');

        $searchable = $this->normalizer->normalize(implode(' ', $parts));
        $title = trim((string) $product->name);

        return [
            'title' => mb_substr($title, 0, 255, 'UTF-8'),
            'normalized_title' => $this->normalizer->normalize($title, 255),
            'searchable_text' => $searchable,
            'content_hash' => hash('sha256', $searchable),
        ];
    }
}
