<?php

namespace App\Services\Ai;

use App\Exceptions\DomainException;
use App\Models\Product;
use App\Services\Ai\Support\CatalogGrounding;
use App\Services\Ai\Support\PromptInjectionGuard;

class ProductQaService
{
    public function __construct(
        private readonly CatalogGrounding $grounding,
        private readonly PromptInjectionGuard $guard,
    ) {}

    /**
     * Answer only from verified product fields — never invent specs/warranty/stock.
     *
     * @return array<string, mixed>
     */
    public function answer(int $productId, string $question, string $locale = 'en'): array
    {
        $inspected = $this->guard->inspect($question);
        $products = $this->grounding->publishedByIds([$productId]);
        $product = $products->first();
        if (! $product instanceof Product) {
            throw new DomainException('Product not found in published catalog.', 404, 'product_not_found');
        }

        $card = $this->grounding->toPublicCard($product);
        $q = mb_strtolower($inspected['sanitized']);

        $answer = null;
        $groundedFields = [];

        if (preg_match('/\b(price|cost|দাম|মূল্য)\b/u', $q)) {
            $answer = $locale === 'bn'
                ? 'ক্যাটালগ মূল্য: '.$card['price_amount_minor'].' '.$card['currency_code'].' (minor units).'
                : 'Catalog price: '.$card['price_amount_minor'].' '.$card['currency_code'].' (minor units).';
            $groundedFields[] = 'price_amount_minor';
        } elseif (preg_match('/\b(brand|ব্র্যান্ড)\b/u', $q)) {
            $answer = $card['brand']['name'] ?? ($locale === 'bn' ? 'ব্র্যান্ড তথ্য নেই।' : 'Brand not set on this product.');
            $groundedFields[] = 'brand';
        } elseif (preg_match('/\b(summary|about|কী|what)\b/u', $q)) {
            $answer = $product->summary ?: ($product->description ? mb_substr(strip_tags((string) $product->description), 0, 400) : null);
            $groundedFields[] = 'summary';
        } else {
            $specs = $product->specifications->take(5)->map(fn ($s) => $s->label.': '.$s->value)->implode('; ');
            $attrs = $product->attributeValues->take(5)->map(function ($av) {
                return ($av->attribute?->name ?? 'attr').': '.($av->option?->label ?? $av->value_text);
            })->implode('; ');
            $facts = trim($specs.($specs && $attrs ? ' | ' : '').$attrs);
            $answer = $facts !== ''
                ? $facts
                : ($locale === 'bn'
                    ? 'এই প্রশ্নের জন্য ক্যাটালগে যাচাইযোগ্য তথ্য নেই। স্টক/ওয়ারেন্টি অনুমান করা হয়নি।'
                    : 'No verified catalog fact matches this question. Stock/warranty are not inferred.');
            if ($facts !== '') {
                $groundedFields[] = 'specifications';
                $groundedFields[] = 'attributes';
            }
        }

        return [
            'product' => $card,
            'question' => $inspected['sanitized'],
            'answer' => $answer,
            'grounded_fields' => $groundedFields,
            'injection_flagged' => $inspected['flagged'],
            'disclaimer' => 'Answers use published catalog data only. AI does not invent specifications, prices, reviews, or warranties.',
            'confidence_calibrated' => false,
        ];
    }
}
