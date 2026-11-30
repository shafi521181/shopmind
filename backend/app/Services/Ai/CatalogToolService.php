<?php

namespace App\Services\Ai;

use App\Exceptions\DomainException;
use App\Models\Product;
use App\Services\Ai\Support\CatalogGrounding;
use App\Services\Ai\Support\PromptInjectionGuard;
use App\Services\Catalog\ProductQueryService;

/**
 * Allowlisted read-only catalog tools. Arguments are validated before any query.
 */
class CatalogToolService
{
    /** @var list<string> */
    private const SEARCH_KEYS = [
        'q', 'max_price_minor', 'min_price_minor', 'category', 'brand', 'color', 'size', 'in_stock', 'on_sale',
    ];

    public function __construct(
        private readonly ProductQueryService $catalog,
        private readonly CatalogGrounding $grounding,
        private readonly ProductComparisonService $comparison,
        private readonly PromptInjectionGuard $guard,
    ) {}

    /**
     * @return list<array<string, mixed>>
     */
    public function definitions(): array
    {
        return [
            [
                'type' => 'function',
                'function' => [
                    'name' => 'search_products',
                    'description' => 'Search published products. Read only. Prices and stock come from the catalog.',
                    'parameters' => [
                        'type' => 'object',
                        'properties' => [
                            'q' => ['type' => 'string'],
                            'max_price_minor' => ['type' => 'integer'],
                            'min_price_minor' => ['type' => 'integer'],
                            'category' => ['type' => 'string'],
                            'brand' => ['type' => 'string'],
                            'color' => ['type' => 'string'],
                            'size' => ['type' => 'string'],
                            'in_stock' => ['type' => 'boolean'],
                            'on_sale' => ['type' => 'boolean'],
                        ],
                    ],
                ],
            ],
            [
                'type' => 'function',
                'function' => [
                    'name' => 'compare_products',
                    'description' => 'Compare up to four published products by id. Read only.',
                    'parameters' => [
                        'type' => 'object',
                        'properties' => [
                            'product_ids' => [
                                'type' => 'array',
                                'items' => ['type' => 'integer'],
                            ],
                        ],
                        'required' => ['product_ids'],
                    ],
                ],
            ],
        ];
    }

    /**
     * @param  array<string, mixed>  $arguments
     * @return array<string, mixed>
     */
    public function execute(string $name, array $arguments): array
    {
        if (! in_array($name, ['search_products', 'compare_products'], true)) {
            return ['error' => 'unknown_tool'];
        }

        if ($name === 'compare_products') {
            return $this->compare($arguments);
        }

        return $this->search($arguments);
    }

    /**
     * @param  array<string, mixed>  $arguments
     * @return array<string, mixed>
     */
    private function search(array $arguments): array
    {
        if ($this->rejected($arguments, self::SEARCH_KEYS)) {
            return ['error' => 'invalid_arguments'];
        }

        $query = trim((string) ($arguments['q'] ?? ''));
        if (mb_strlen($query) > 120 || $this->unsafe($query)) {
            return ['error' => 'invalid_arguments'];
        }

        $filters = ['per_page' => (int) config('shopmind.ai.limits.max_products_per_response', 8)];
        if ($query !== '') {
            $filters['q'] = $query;
        }
        foreach (['max_price_minor' => 'max_price', 'min_price_minor' => 'min_price'] as $from => $to) {
            if (! array_key_exists($from, $arguments)) {
                continue;
            }
            if (! is_int($arguments[$from]) && ! ctype_digit((string) $arguments[$from])) {
                return ['error' => 'invalid_arguments'];
            }
            $amount = (int) $arguments[$from];
            if ($amount < 0 || $amount > 100_000_000) {
                return ['error' => 'invalid_arguments'];
            }
            $filters[$to] = $amount;
        }
        foreach (['category', 'brand', 'color', 'size'] as $key) {
            if (! array_key_exists($key, $arguments) || $arguments[$key] === null) {
                continue;
            }
            if (! is_string($arguments[$key]) || mb_strlen($arguments[$key]) > 80 || $this->unsafe($arguments[$key])) {
                return ['error' => 'invalid_arguments'];
            }
        }
        if (isset($arguments['category'])) {
            $filters['category'] = $arguments['category'];
        }
        if (isset($arguments['brand'])) {
            $filters['brand'] = $arguments['brand'];
        }
        if (isset($arguments['color'])) {
            $filters['variant_color'] = $arguments['color'];
        }
        if (isset($arguments['size'])) {
            $filters['variant_size'] = $arguments['size'];
        }
        if (array_key_exists('on_sale', $arguments)) {
            $filters['on_sale'] = (bool) $arguments['on_sale'];
        }
        if (! empty($arguments['in_stock'])) {
            $filters['availability'] = 'in_stock';
        }

        $page = $this->catalog->listPublished($filters);
        $cards = [];
        foreach ($page->items() as $product) {
            if (! $product instanceof Product) {
                continue;
            }
            $cards[] = $this->card($product);
            if (count($cards) >= (int) config('shopmind.ai.limits.max_products_per_response', 8)) {
                break;
            }
        }

        return ['products' => $cards];
    }

    /**
     * @param  array<string, mixed>  $arguments
     * @return array<string, mixed>
     */
    private function compare(array $arguments): array
    {
        $ids = $arguments['product_ids'] ?? null;
        if (! is_array($ids) || count($ids) < 2 || count($ids) > 4) {
            return ['error' => 'invalid_arguments'];
        }
        $clean = [];
        foreach ($ids as $id) {
            if (! is_int($id) && ! ctype_digit((string) $id)) {
                return ['error' => 'invalid_arguments'];
            }
            $clean[] = (int) $id;
        }

        try {
            $result = $this->comparison->compare($clean);
        } catch (DomainException) {
            return ['error' => 'invalid_arguments'];
        }
        $products = $this->grounding->publishedByIds($clean);

        return [
            'products' => array_map(fn (Product $product) => $this->card($product), $products->all()),
            'comparison' => $result['rows'] ?? $result,
        ];
    }

    /**
     * @param  array<string, mixed>  $arguments
     * @param  list<string>  $allowed
     */
    private function rejected(array $arguments, array $allowed): bool
    {
        foreach (array_keys($arguments) as $key) {
            if (! in_array($key, $allowed, true)) {
                return true;
            }
        }

        return false;
    }

    private function unsafe(string $value): bool
    {
        return $this->guard->inspect($value)['flagged'];
    }

    /**
     * @return array<string, mixed>
     */
    private function card(Product $product): array
    {
        $card = $this->grounding->toPublicCard($product);
        unset($card['summary']);

        return $card;
    }
}
