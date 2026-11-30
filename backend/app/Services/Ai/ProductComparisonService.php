<?php

namespace App\Services\Ai;

use App\Exceptions\DomainException;
use App\Models\Product;
use App\Services\Ai\Support\CatalogGrounding;

class ProductComparisonService
{
    public function __construct(
        private readonly CatalogGrounding $grounding,
    ) {}

    /**
     * Compare only verified published products / attributes from MySQL.
     *
     * @param  list<int>  $productIds
     * @return array<string, mixed>
     */
    public function compare(array $productIds): array
    {
        $products = $this->grounding->publishedByIds($productIds);
        if ($products->count() < 2) {
            throw new DomainException(
                'At least two published catalog products are required for comparison.',
                422,
                'compare_insufficient_products',
            );
        }

        $attributeKeys = [];
        foreach ($products as $product) {
            foreach ($product->attributeValues as $av) {
                $code = $av->attribute?->code;
                if ($code) {
                    $attributeKeys[$code] = $av->attribute?->name ?? $code;
                }
            }
            foreach ($product->specifications as $spec) {
                $attributeKeys['spec:'.$spec->label] = $spec->label;
            }
        }

        $rows = [];
        foreach ($attributeKeys as $key => $label) {
            $row = ['attribute' => $label, 'values' => []];
            foreach ($products as $product) {
                $row['values'][$product->id] = $this->attributeValue($product, $key);
            }
            $rows[] = $row;
        }

        return [
            'products' => $this->grounding->cards($products),
            'attributes' => $rows,
            'price_row' => $products->mapWithKeys(fn (Product $p) => [
                $p->id => [
                    'price_amount_minor' => $p->defaultVariant()?->price_amount_minor ?? $p->default_price_amount_minor,
                    'currency_code' => $p->currency_code ?? 'BDT',
                    'source' => 'mysql_catalog',
                ],
            ])->all(),
            'disclaimer' => 'Comparison uses verified catalog attributes only. AI does not invent specs, warranties, or stock.',
            'confidence_calibrated' => false,
        ];
    }

    private function attributeValue(Product $product, string $key): ?string
    {
        if (str_starts_with($key, 'spec:')) {
            $label = substr($key, 5);
            $spec = $product->specifications->firstWhere('label', $label);

            return $spec?->value;
        }

        $av = $product->attributeValues->first(fn ($v) => $v->attribute?->code === $key);
        if (! $av) {
            return null;
        }

        return $av->option?->label ?? $av->value_text;
    }
}
