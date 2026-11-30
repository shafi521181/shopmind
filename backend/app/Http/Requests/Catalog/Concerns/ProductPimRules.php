<?php

namespace App\Http\Requests\Catalog\Concerns;

use App\Support\ImageReferenceRules;
use Illuminate\Validation\Rule;

trait ProductPimRules
{
    /**
     * @return array<string, mixed>
     */
    protected function productPimFieldRules(bool $creating = false): array
    {
        $req = $creating ? 'required' : 'sometimes';

        return [
            'name' => [$req, 'string', 'max:255'],
            'slug' => [$creating ? 'nullable' : 'sometimes', 'string', 'max:255', 'alpha_dash'],
            'brand_id' => ['nullable', 'integer', 'exists:brands,id'],
            'category_id' => ['nullable', 'integer', 'exists:categories,id'],
            'additional_category_ids' => ['sometimes', 'array'],
            'additional_category_ids.*' => ['integer', 'exists:categories,id'],
            'summary' => ['nullable', 'string', 'max:1000'],
            'description' => ['nullable', 'string'],
            'product_type' => ['sometimes', Rule::in(['simple', 'variable', 'bundle'])],
            'visibility' => ['sometimes', Rule::in(['catalog', 'search', 'hidden'])],
            'seo_title' => ['nullable', 'string', 'max:255'],
            'seo_description' => ['nullable', 'string', 'max:512'],
            'seo_keywords' => ['nullable', 'string', 'max:512'],
            'tags' => ['sometimes', 'nullable', 'array', 'max:30'],
            'tags.*' => ['string', 'max:50'],
            'canonical_url' => ['nullable', 'string', 'max:512', 'url'],
            'og_image_path' => ImageReferenceRules::rules(512),
            'search_visibility' => ['sometimes', 'boolean'],
            'is_featured' => ['sometimes', 'boolean'],
            'currency_code' => ['sometimes', 'string', 'size:3'],
            'tax_class' => ['nullable', 'string', 'max:64'],
            'shipping_class' => ['nullable', 'string', 'max:64'],
            'package_weight_grams' => ['nullable', 'integer', 'min:0'],
            'length_mm' => ['nullable', 'integer', 'min:0'],
            'width_mm' => ['nullable', 'integer', 'min:0'],
            'height_mm' => ['nullable', 'integer', 'min:0'],
            'is_fragile' => ['sometimes', 'boolean'],
            'warranty_months' => ['nullable', 'integer', 'min:0', 'max:1200'],
            'warranty_text' => ['nullable', 'string', 'max:512'],
            'low_stock_threshold' => ['nullable', 'integer', 'min:0'],
            'ai_recommendation_eligible' => ['sometimes', 'boolean'],
            'ai_description_draft' => ['nullable', 'string'],
            'ai_seo_draft' => ['nullable', 'string'],
            'ai_content_status' => ['sometimes', Rule::in(['none', 'draft', 'pending_review', 'approved', 'rejected'])],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    protected function productNestedCollectionRules(): array
    {
        return [
            'specifications' => ['sometimes', 'array'],
            'specifications.*.label' => ['required_with:specifications', 'string', 'max:255'],
            'specifications.*.value' => ['required_with:specifications', 'string', 'max:1000'],
            'specifications.*.group_name' => ['nullable', 'string', 'max:64'],
            'specifications.*.sort_order' => ['nullable', 'integer', 'min:0'],
            'attribute_values' => ['sometimes', 'array'],
            'attribute_values.*.attribute_id' => ['required_with:attribute_values', 'integer', 'exists:attributes,id'],
            'attribute_values.*.attribute_option_id' => ['nullable', 'integer', 'exists:attribute_options,id'],
            'attribute_values.*.value_text' => ['nullable', 'string', 'max:255'],
            'attribute_values.*.product_variant_id' => ['nullable', 'integer', 'exists:product_variants,id'],
            'relations' => ['sometimes', 'array'],
            'relations.*.related_product_id' => ['required_with:relations', 'integer', 'exists:products,id'],
            'relations.*.relation_type' => ['required_with:relations', Rule::in(['related', 'upsell', 'cross_sell'])],
            'relations.*.sort_order' => ['nullable', 'integer', 'min:0'],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    protected function variantPimFieldRules(bool $creating = false): array
    {
        $req = $creating ? 'required' : 'sometimes';

        return [
            'sku' => [$req, 'string', 'max:64'],
            'name' => [$req, 'string', 'max:255'],
            'price_amount_minor' => [$req, 'integer', 'min:0'],
            'compare_at_amount_minor' => ['nullable', 'integer', 'min:0'],
            'cost_amount_minor' => ['nullable', 'integer', 'min:0'],
            'currency_code' => ['nullable', 'string', 'size:3'],
            'barcode' => ['nullable', 'string', 'max:64'],
            'weight_grams' => ['nullable', 'integer', 'min:0'],
            'package_weight_grams' => ['nullable', 'integer', 'min:0'],
            'length_mm' => ['nullable', 'integer', 'min:0'],
            'width_mm' => ['nullable', 'integer', 'min:0'],
            'height_mm' => ['nullable', 'integer', 'min:0'],
            'sale_starts_at' => ['nullable', 'date'],
            'sale_ends_at' => ['nullable', 'date', 'after_or_equal:sale_starts_at'],
            'is_default' => ['sometimes', 'boolean'],
            'status' => ['sometimes', Rule::in(['active', 'inactive', 'discontinued'])],
            'attribute_values' => ['sometimes', 'array', 'max:10'],
            'attribute_values.*.attribute_id' => ['required', 'integer', 'exists:attributes,id'],
            'attribute_values.*.attribute_option_id' => ['nullable', 'integer', 'exists:attribute_options,id'],
            'attribute_values.*.value_text' => ['nullable', 'string', 'max:255'],
        ];
    }
}
