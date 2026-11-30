<?php

namespace App\Services\Catalog;

use App\Http\Resources\Catalog\ProductCardResource;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use App\Services\Ai\IntentExtractionService;
use App\Services\Search\LexicalCandidateRetriever;
use App\Services\Search\SearchSynonymDictionary;
use Illuminate\Database\Eloquent\Builder;

/**
 * Public autocomplete. Product hits come from AI-2B lexical retrieval and are
 * revalidated against the published catalog. Brands and categories are real rows
 * that currently have a publicly visible product.
 */
class CatalogSuggestionService
{
    public function __construct(
        private readonly IntentExtractionService $intents,
        private readonly LexicalCandidateRetriever $lexical,
        private readonly SearchSynonymDictionary $synonyms,
    ) {}

    /**
     * @return array{
     *     query: string,
     *     groups: array{
     *         queries: list<array{label: string, q: string, url: string}>,
     *         products: list<array<string, mixed>>,
     *         brands: list<array{id: int, name: string, slug: string, url: string}>,
     *         categories: list<array{id: int, name: string, slug: string, url: string}>
     *     }
     * }
     */
    public function suggest(string $raw): array
    {
        $query = trim($raw);
        $empty = [
            'query' => $query,
            'groups' => [
                'queries' => [],
                'products' => [],
                'brands' => [],
                'categories' => [],
            ],
        ];
        if (mb_strlen($query) < 2) {
            return $empty;
        }

        $parsed = $this->intents->parse($query);
        $filters = is_array($parsed['filters'] ?? null) ? $parsed['filters'] : [];
        // Intent drops a keyword that is only the matched category or brand name.
        // Search that real catalog name so "শাড়ি" still finds published sarees.
        $keyword = trim((string) ($filters['q'] ?? ''));
        if ($keyword === '') {
            $keyword = $this->subjectName($filters) ?: $query;
        }
        $completions = $this->completionsFor($query);

        return [
            'query' => $query,
            'groups' => [
                'queries' => array_map(fn (array $item) => [
                    'label' => $item['label'],
                    'q' => $item['q'],
                    'url' => '/search?q='.rawurlencode($item['q']),
                ], $completions),
                'products' => $this->products($keyword, $completions),
                'brands' => $this->entities(Brand::class, $query, isset($filters['brand']) ? (string) $filters['brand'] : null),
                'categories' => $this->entities(Category::class, $query, isset($filters['category']) ? (string) $filters['category'] : null),
            ],
        ];
    }

    /**
     * @return list<array{label: string, q: string}>
     */
    private function completionsFor(string $query): array
    {
        $parts = preg_split('/\s+/u', $query) ?: [];
        $last = (string) (end($parts) ?: $query);
        $merged = [];
        foreach ([...$this->synonyms->completions($query, 4), ...$this->synonyms->completions($last, 4)] as $item) {
            $merged[$item['q']] = $item;
        }

        return array_slice(array_values($merged), 0, 4);
    }

    /**
     * @param  list<array{label: string, q: string}>  $completions
     * @return list<array<string, mixed>>
     */
    private function products(string $keyword, array $completions): array
    {
        if ($keyword === '') {
            return [];
        }

        $hits = $this->lexical->search($keyword, 6)['hits'];
        $extra = $completions[0]['q'] ?? '';
        if ($extra !== '' && mb_strtolower($extra) !== mb_strtolower($keyword)) {
            $hits = array_merge($hits, $this->lexical->search($extra, 6)['hits']);
        }

        $ordered = [];
        foreach ($hits as $hit) {
            $id = (int) $hit['product_id'];
            if (! isset($ordered[$id])) {
                $ordered[$id] = true;
            }
        }
        if ($ordered === []) {
            return [];
        }

        $products = Product::query()
            ->published()
            ->where(function (Builder $query) {
                $query->whereNull('search_visibility')->orWhere('search_visibility', true);
            })
            ->whereIn('id', array_keys($ordered))
            ->with([
                'brand:id,name,slug',
                'media' => fn ($q) => $q->orderBy('sort_order'),
                'variants' => fn ($q) => $q->where('status', 'active'),
            ])
            ->get()
            ->keyBy('id');

        $cards = [];
        foreach (array_keys($ordered) as $id) {
            $product = $products->get($id);
            if (! $product) {
                continue;
            }
            $card = (new ProductCardResource($product))->resolve();
            $image = $card['primary_image'] ?? null;
            if ($image instanceof \Illuminate\Http\Resources\Json\JsonResource) {
                $image = $image->resolve();
            }
            $cards[] = [
                'id' => $card['id'],
                'name' => $card['name'],
                'slug' => $card['slug'],
                'url' => '/products/'.$card['slug'],
                'image_url' => is_array($image) ? ($image['url'] ?? null) : null,
                'price' => $card['price'],
                'brand' => isset($card['brand']['name']) ? [
                    'name' => $card['brand']['name'],
                    'slug' => $card['brand']['slug'],
                ] : null,
            ];
            if (count($cards) >= 5) {
                break;
            }
        }

        return $cards;
    }

    /**
     * Category or brand name already resolved by intent parsing.
     *
     * @param  array<string, mixed>  $filters
     */
    private function subjectName(array $filters): string
    {
        if (! empty($filters['category'])) {
            $name = Category::query()->active()->where('slug', $filters['category'])->value('name');
            if (is_string($name) && $name !== '') {
                return $name;
            }
        }
        if (! empty($filters['brand'])) {
            $name = Brand::query()->active()->where('slug', $filters['brand'])->value('name');
            if (is_string($name) && $name !== '') {
                return $name;
            }
        }

        return '';
    }

    /**
     * @param  class-string<Brand|Category>  $model
     * @return list<array{id: int, name: string, slug: string, url: string}>
     */
    private function entities(string $model, string $query, ?string $slug = null): array
    {
        $prefix = $this->likePrefix($query);
        $path = $model === Brand::class ? '/brands/' : '/categories/';
        $visible = function (Builder $products) {
            $products->published()->where(function (Builder $visible) {
                $visible->whereNull('search_visibility')->orWhere('search_visibility', true);
            });
        };

        $rows = $model::query()
            ->active()
            ->where(function (Builder $builder) use ($prefix) {
                $builder->where('name', 'like', $prefix)
                    ->orWhere('slug', 'like', $prefix);
            })
            ->whereHas('products', $visible)
            ->orderBy('name')
            ->limit(3)
            ->get(['id', 'name', 'slug']);

        if (is_string($slug) && $slug !== '') {
            $preferred = $model::query()
                ->active()
                ->where('slug', $slug)
                ->whereHas('products', $visible)
                ->first(['id', 'name', 'slug']);
            if ($preferred && ! $rows->contains('id', $preferred->id)) {
                $rows->prepend($preferred);
            }
        }

        return $rows
            ->take(3)
            ->map(fn ($row) => [
                'id' => (int) $row->id,
                'name' => (string) $row->name,
                'slug' => (string) $row->slug,
                'url' => $path.$row->slug,
            ])
            ->values()
            ->all();
    }

    private function likePrefix(string $value): string
    {
        return addcslashes($value, '%_\\').'%';
    }
}
