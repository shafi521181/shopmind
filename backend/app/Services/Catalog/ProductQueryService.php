<?php

namespace App\Services\Catalog;

use App\Models\Attribute;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use App\Models\ProductAttributeValue;
use App\Models\ProductSearchDocument;
use App\Services\Ai\IntentExtractionService;
use App\Services\Search\LexicalCandidateRetriever;
use App\Support\StockStatus;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;

class ProductQueryService
{
    public function __construct(
        private readonly IntentExtractionService $intents,
        private readonly LexicalCandidateRetriever $lexical,
    ) {}

    /**
     * Public listing — only approved published products.
     *
     * @param  array{
     *     q?: string|null,
     *     category?: string|null,
     *     brand?: string|null,
     *     min_price?: int|null,
     *     max_price?: int|null,
     *     attribute?: array<string, string|list<string>>,
     *     sort?: string|null,
     *     per_page?: int|null,
     *     featured?: bool|null
     * }  $filters
     */
    public function listPublished(array $filters = []): LengthAwarePaginator
    {
        $filters = $this->preparePublicSearch($filters);
        $query = Product::query()
            ->published()
            ->where(function ($q) {
                $q->whereNull('search_visibility')->orWhere('search_visibility', true);
            })
            ->with([
                'brand:id,name,slug',
                'category:id,name,slug',
                'media' => fn ($q) => $q->orderBy('sort_order'),
                'variants' => fn ($q) => $q->where('status', 'active'),
                'variants.inventoryBalances',
            ]);

        $this->applyFilters($query, $filters);

        $sort = $filters['sort'] ?? 'newest';
        if ($sort === 'relevance' && ! empty($filters['rank_ids']) && is_array($filters['rank_ids'])) {
            $this->orderByRank($query, $filters['rank_ids']);
        } else {
            match ($sort) {
                'price_asc' => $query->orderBy('default_price_amount_minor'),
                'price_desc' => $query->orderByDesc('default_price_amount_minor'),
                'name' => $query->orderBy('name'),
                'featured' => $query->orderByDesc('is_featured')->orderByDesc('published_at'),
                default => $query->orderByDesc('published_at'),
            };
            $query->orderByDesc('products.id');
        }

        $perPage = min(max((int) ($filters['per_page'] ?? 20), 1), 100);

        return $query->paginate($perPage);
    }

    public function findPublishedBySlug(string $slug): ?Product
    {
        return Product::query()
            ->published()
            ->where('slug', $slug)
            ->with([
                'brand',
                'category.specificationTemplates',
                'media',
                'specifications',
                'variants' => fn ($q) => $q->where('status', 'active'),
                'variants.inventoryBalances',
                'attributeValues.attribute',
                'attributeValues.option',
                'relations',
            ])
            ->first();
    }

    /**
     * Staff listing — may include drafts/archived.
     * Slim eager loads for directory rows (M3). Full graphs belong on show().
     *
     * @param  array<string, mixed>  $filters
     */
    public function listForStaff(array $filters = []): LengthAwarePaginator
    {
        $query = Product::query()->with([
            'brand:id,name,slug',
            'category:id,name,slug',
            'media' => fn ($q) => $q->orderByDesc('is_primary')->orderBy('sort_order'),
            'variants' => fn ($q) => $q
                ->select([
                    'id', 'product_id', 'sku', 'barcode', 'price_amount_minor',
                    'compare_at_amount_minor', 'currency_code', 'is_default', 'status',
                ])
                ->where(function (Builder $v) {
                    // Keep the default variant, or the earliest variant when none is marked default.
                    // The min-id lookup is correlated to the already page-scoped variant rows.
                    $v->where('is_default', true)
                        ->orWhereRaw('product_variants.id = (SELECT MIN(pv_min.id) FROM product_variants AS pv_min WHERE pv_min.product_id = product_variants.product_id AND pv_min.deleted_at IS NULL)');
                })
                ->with(['inventoryBalances:id,product_variant_id,on_hand,reserved']),
        ]);

        if (! empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }
        if (! empty($filters['q'])) {
            $q = (string) $filters['q'];
            $query->where(function (Builder $builder) use ($q) {
                $builder->where('name', 'like', "%{$q}%")
                    ->orWhere('slug', 'like', "%{$q}%")
                    ->orWhereHas('variants', function (Builder $variants) use ($q) {
                        $variants->where('sku', 'like', "%{$q}%")
                            ->orWhere('barcode', 'like', "%{$q}%");
                    })
                    ->orWhereHas('category', fn (Builder $c) => $c->where('name', 'like', "%{$q}%"))
                    ->orWhereHas('brand', fn (Builder $b) => $b->where('name', 'like', "%{$q}%"));
            });
        }
        if (! empty($filters['category_id'])) {
            $query->where('category_id', (int) $filters['category_id']);
        }
        if (! empty($filters['brand_id'])) {
            $query->where('brand_id', (int) $filters['brand_id']);
        }
        if (! empty($filters['created_from'])) {
            $query->whereDate('created_at', '>=', $filters['created_from']);
        }
        if (! empty($filters['created_to'])) {
            $query->whereDate('created_at', '<=', $filters['created_to']);
        }
        if (isset($filters['min_price']) && $filters['min_price'] !== '' && $filters['min_price'] !== null) {
            $query->where('default_price_amount_minor', '>=', (int) $filters['min_price']);
        }
        if (isset($filters['max_price']) && $filters['max_price'] !== '' && $filters['max_price'] !== null) {
            $query->where('default_price_amount_minor', '<=', (int) $filters['max_price']);
        }

        $stockStatus = $filters['stock_status'] ?? null;
        if (in_array($stockStatus, ['in_stock', 'out_of_stock', 'low_stock'], true)) {
            $query->whereExists(function ($sub) use ($stockStatus) {
                $sub->selectRaw('1')
                    ->from('product_variants as pv')
                    ->leftJoin('inventory_balances as ib', 'ib.product_variant_id', '=', 'pv.id')
                    ->whereColumn('pv.product_id', 'products.id')
                    ->whereNull('pv.deleted_at')
                    ->where('pv.is_default', true)
                    ->groupBy('pv.id');

                if ($stockStatus === 'out_of_stock') {
                    $sub->havingRaw('COALESCE(SUM(ib.on_hand - ib.reserved), 0) <= 0');
                } elseif ($stockStatus === 'low_stock') {
                    $sub->havingRaw('COALESCE(SUM(ib.on_hand - ib.reserved), 0) > 0')
                        ->havingRaw('COALESCE(SUM(ib.on_hand - ib.reserved), 0) <= 5');
                } else {
                    $sub->havingRaw('COALESCE(SUM(ib.on_hand - ib.reserved), 0) > 0');
                }
            });
        }

        $sort = (string) ($filters['sort'] ?? 'updated_at');
        $dir = strtolower((string) ($filters['dir'] ?? 'desc')) === 'asc' ? 'asc' : 'desc';
        $allowedSorts = [
            'name' => 'name',
            'created_at' => 'created_at',
            'updated_at' => 'updated_at',
            'price' => 'default_price_amount_minor',
            'status' => 'status',
            'published_at' => 'published_at',
        ];
        $column = $allowedSorts[$sort] ?? 'updated_at';
        $query->orderBy($column, $dir)->orderByDesc('id');

        $perPage = min(max((int) ($filters['per_page'] ?? 25), 1), 100);
        $page = max((int) ($filters['page'] ?? 1), 1);

        return $query->paginate($perPage, [
            'id',
            'brand_id',
            'category_id',
            'name',
            'slug',
            'status',
            'currency_code',
            'default_price_amount_minor',
            'is_featured',
            'published_at',
            'created_at',
            'updated_at',
        ], 'page', $page);
    }

    /**
     * Authoritative KPI counts for staff directory (not derived from a single page of rows).
     *
     * @param  array<string, mixed>  $filters
     * @return array{total: int, published: int, draft: int, archived: int}
     */
    public function staffSummary(array $filters = []): array
    {
        $base = Product::query();
        if (! empty($filters['category_id'])) {
            $base->where('category_id', (int) $filters['category_id']);
        }
        if (! empty($filters['brand_id'])) {
            $base->where('brand_id', (int) $filters['brand_id']);
        }

        return [
            'total' => (clone $base)->count(),
            'published' => (clone $base)->where('status', 'published')->count(),
            'draft' => (clone $base)->where('status', 'draft')->count(),
            'archived' => (clone $base)->where('status', 'archived')->count(),
        ];
    }

    /**
     * Facet contract for storefront filters — only from published catalog.
     *
     * @param  array<string, mixed>  $filters
     * @return array{categories: list<array<string, mixed>>, brands: list<array<string, mixed>>, price: array{min_minor: int|null, max_minor: int|null}, availability: list<array{value: string, count: int}>, attributes: list<array<string, mixed>>}
     */
    public function facets(array $filters = []): array
    {
        $filters = $this->preparePublicSearch($filters);
        unset($filters['rank_ids']);
        // Each facet counts against every active filter except its own dimension.
        $scoped = function (array $without, ?string $withoutAttribute = null) use ($filters): Builder {
            $query = Product::query()->published()->where(function ($q) {
                $q->whereNull('search_visibility')->orWhere('search_visibility', true);
            });
            $scopedFilters = array_diff_key($filters, array_flip($without));
            if ($withoutAttribute !== null && isset($scopedFilters['attribute']) && is_array($scopedFilters['attribute'])) {
                unset($scopedFilters['attribute'][$withoutAttribute]);
            }
            $this->applyFilters($query, $scopedFilters);

            return $query;
        };
        $base = $scoped([]);

        $categoryCounts = (clone $base)
            ->selectRaw('category_id, COUNT(*) as aggregate')
            ->whereNotNull('category_id')
            ->groupBy('category_id')
            ->pluck('aggregate', 'category_id');

        $brandCounts = $scoped(['brand'])
            ->selectRaw('brand_id, COUNT(*) as aggregate')
            ->whereNotNull('brand_id')
            ->groupBy('brand_id')
            ->pluck('aggregate', 'brand_id');

        $price = $scoped(['min_price', 'max_price'])
            ->selectRaw('MIN(default_price_amount_minor) as min_minor, MAX(default_price_amount_minor) as max_minor')
            ->first();

        $availability = [];
        foreach (StockStatus::VALUES as $status) {
            $counted = $scoped(['availability']);
            StockStatus::applyFilter($counted, [$status]);
            $availability[] = ['value' => $status, 'count' => $counted->count()];
        }

        $categories = Category::query()
            ->active()
            ->whereIn('id', $categoryCounts->keys())
            ->orderBy('sort_order')
            ->get(['id', 'name', 'slug', 'parent_id'])
            ->map(fn (Category $c) => [
                'id' => $c->id,
                'name' => $c->name,
                'slug' => $c->slug,
                'parent_id' => $c->parent_id,
                'count' => (int) ($categoryCounts[$c->id] ?? 0),
            ])
            ->values()
            ->all();

        $brands = Brand::query()
            ->active()
            ->whereIn('id', $brandCounts->keys())
            ->orderBy('name')
            ->get(['id', 'name', 'slug'])
            ->map(fn (Brand $b) => [
                'id' => $b->id,
                'name' => $b->name,
                'slug' => $b->slug,
                'count' => (int) ($brandCounts[$b->id] ?? 0),
            ])
            ->values()
            ->all();

        $attributes = $this->attributeFacets(
            fn (string $code) => $scoped([], $code)->pluck('id'),
        );

        return [
            'categories' => $categories,
            'brands' => $brands,
            'price' => [
                'min_minor' => $price?->min_minor !== null ? (int) $price->min_minor : null,
                'max_minor' => $price?->max_minor !== null ? (int) $price->max_minor : null,
                'currency_code' => 'BDT',
            ],
            'availability' => $availability,
            'attributes' => $attributes,
        ];
    }

    /**
     * Option counts are distinct products, scoped by every filter except that attribute's own.
     *
     * @param  callable(string): Collection<int, int|string>  $productIdsFor
     * @return list<array<string, mixed>>
     */
    private function attributeFacets(callable $productIdsFor): array
    {
        $attributes = Attribute::query()
            ->where('is_filterable', true)
            ->with('options')
            ->get();

        $result = [];
        foreach ($attributes as $attribute) {
            $productIds = $productIdsFor((string) $attribute->code);
            if ($productIds->isEmpty()) {
                continue;
            }

            $values = ProductAttributeValue::query()
                ->whereIn('product_id', $productIds)
                ->where('attribute_id', $attribute->id)
                ->get();

            if ($values->isEmpty()) {
                continue;
            }

            $options = [];
            foreach ($attribute->options as $option) {
                $count = $values->where('attribute_option_id', $option->id)->pluck('product_id')->unique()->count();
                if ($count > 0) {
                    $options[] = [
                        'value' => $option->value,
                        'label' => $option->label,
                        'count' => $count,
                    ];
                }
            }

            $textValues = $values->whereNull('attribute_option_id')
                ->filter(fn ($v) => filled($v->value_text))
                ->unique(fn ($v) => $v->product_id.'|'.$v->value_text)
                ->pluck('value_text')
                ->countBy()
                ->map(fn ($count, $text) => [
                    'value' => (string) $text,
                    'label' => (string) $text,
                    'count' => (int) $count,
                ])
                ->values()
                ->all();

            $result[] = [
                'code' => $attribute->code,
                'name' => $attribute->name,
                'type' => $attribute->type,
                'options' => array_values(array_merge($options, $textValues)),
            ];
        }

        return $result;
    }

    /**
     * When a public query is present and the search index exists, reuse AI-2B
     * lexical retrieval. Explicit request filters stay in place. A query price
     * ceiling is combined by taking the tighter bound. Totals are the eligible
     * rows inside the candidate cap, not an invented catalog-wide count.
     *
     * @param  array<string, mixed>  $filters
     * @return array<string, mixed>
     */
    private function preparePublicSearch(array $filters): array
    {
        $raw = trim((string) ($filters['q'] ?? ''));
        if ($raw === '' || ! ProductSearchDocument::query()->exists()) {
            return $filters;
        }

        $parsed = $this->intents->parse($raw);
        $found = is_array($parsed['filters'] ?? null) ? $parsed['filters'] : [];

        if (isset($found['max_price'])) {
            $filters['max_price'] = isset($filters['max_price']) && $filters['max_price'] !== ''
                ? min((int) $filters['max_price'], (int) $found['max_price'])
                : (int) $found['max_price'];
        }
        if (isset($found['min_price'])) {
            $filters['min_price'] = isset($filters['min_price']) && $filters['min_price'] !== ''
                ? max((int) $filters['min_price'], (int) $found['min_price'])
                : (int) $found['min_price'];
        }
        foreach (['category', 'brand', 'on_sale', 'availability', 'variant_color', 'variant_size'] as $key) {
            if (($filters[$key] ?? null) === null || $filters[$key] === '' || $filters[$key] === []) {
                if (isset($found[$key]) && $found[$key] !== '' && $found[$key] !== []) {
                    $filters[$key] = $found[$key];
                }
            }
        }

        $keyword = trim((string) ($found['q'] ?? ''));
        if ($keyword === '') {
            unset($filters['q']);

            return $filters;
        }

        $limit = max(1, (int) config('shopmind.ai.search.catalog_candidate_limit', 200));
        $ids = array_map(
            fn (array $hit): int => (int) $hit['product_id'],
            $this->lexical->search($keyword, $limit)['hits'],
        );
        if ($ids === []) {
            $filters['q'] = $keyword;

            return $filters;
        }

        unset($filters['q']);
        $filters['ids'] = $ids;
        $filters['rank_ids'] = $ids;

        return $filters;
    }

    /**
     * @param  list<int>  $ids
     */
    private function orderByRank(Builder $query, array $ids): void
    {
        $ids = array_values(array_map('intval', $ids));
        $cases = [];
        foreach ($ids as $index => $id) {
            $cases[] = 'WHEN '.$id.' THEN '.$index;
        }
        $query->orderByRaw('CASE products.id '.implode(' ', $cases).' ELSE '.count($ids).' END')
            ->orderBy('products.id');
    }

    /**
     * @param  array<string, mixed>  $filters
     */
    private function applyFilters(Builder $query, array $filters): void
    {
        if (array_key_exists('ids', $filters)) {
            $ids = array_values(array_unique(array_map('intval', (array) $filters['ids'])));
            $query->whereIn('products.id', $ids === [] ? [0] : $ids);
        }

        if (! empty($filters['q'])) {
            $q = $filters['q'];
            $query->where(function (Builder $builder) use ($q) {
                $builder->where('name', 'like', "%{$q}%")
                    ->orWhere('summary', 'like', "%{$q}%");
            });
        }

        if (! empty($filters['category'])) {
            $category = Category::query()->where('slug', $filters['category'])->orWhere('id', $filters['category'])->first();
            if ($category) {
                $ids = $this->categorySubtreeIds($category);
                $query->whereIn('category_id', $ids);
            } else {
                $query->whereRaw('1 = 0');
            }
        }

        if (! empty($filters['brand'])) {
            $refs = array_values(array_filter(array_map(
                'trim',
                is_array($filters['brand']) ? $filters['brand'] : explode(',', (string) $filters['brand']),
            ), fn (string $ref) => $ref !== ''));
            $brandIds = Brand::query()
                ->where(function (Builder $builder) use ($refs) {
                    $builder->whereIn('slug', $refs)
                        ->orWhereIn('id', array_filter($refs, 'ctype_digit'));
                })
                ->pluck('id');
            if ($brandIds->isNotEmpty()) {
                $query->whereIn('brand_id', $brandIds);
            } else {
                $query->whereRaw('1 = 0');
            }
        }

        if (filter_var($filters['on_sale'] ?? false, FILTER_VALIDATE_BOOLEAN)) {
            $now = now();
            $query->whereHas('variants', function (Builder $variant) use ($now) {
                $variant->where('status', 'active')
                    ->whereNotNull('compare_at_amount_minor')
                    ->whereColumn('compare_at_amount_minor', '>', 'price_amount_minor')
                    ->where(fn (Builder $w) => $w->whereNull('sale_starts_at')->orWhere('sale_starts_at', '<=', $now))
                    ->where(fn (Builder $w) => $w->whereNull('sale_ends_at')->orWhere('sale_ends_at', '>=', $now));
            });
        }

        if (isset($filters['min_price'])) {
            $query->where('default_price_amount_minor', '>=', (int) $filters['min_price']);
        }
        if (isset($filters['max_price'])) {
            $query->where('default_price_amount_minor', '<=', (int) $filters['max_price']);
        }

        if (! empty($filters['variant_color'])) {
            $color = str_replace(['%', '_'], '', (string) $filters['variant_color']);
            if ($color !== '') {
                $query->whereHas('variants', function (Builder $variant) use ($color) {
                    $variant->where('status', 'active')->where(function (Builder $inner) use ($color) {
                        $inner->where('name', 'like', '%'.$color.'%')
                            ->orWhere('sku', 'like', '%'.$color.'%');
                    });
                });
            }
        }

        if (! empty($filters['variant_size'])) {
            $size = strtoupper((string) preg_replace('/[^A-Za-z0-9]/', '', (string) $filters['variant_size']));
            if ($size !== '') {
                $query->whereHas('variants', function (Builder $variant) use ($size) {
                    $variant->where('status', 'active')->where(function (Builder $inner) use ($size) {
                        $inner->where('name', 'like', '% '.$size)
                            ->orWhere('name', 'like', '%/'.$size)
                            ->orWhere('name', 'like', '% '.$size.' %')
                            ->orWhere('sku', 'like', '%-'.$size)
                            ->orWhere('sku', 'like', '%-'.$size.'-%');
                    });
                });
            }
        }

        if (! empty($filters['availability'])) {
            $statuses = is_array($filters['availability'])
                ? $filters['availability']
                : explode(',', (string) $filters['availability']);
            StockStatus::applyFilter($query, array_map('trim', $statuses));
        }

        if (($filters['featured'] ?? null) === true || ($filters['featured'] ?? null) === '1') {
            $query->where('is_featured', true);
        }

        if (! empty($filters['attribute']) && is_array($filters['attribute'])) {
            foreach ($filters['attribute'] as $code => $value) {
                $values = is_array($value) ? $value : [$value];
                $query->whereHas('attributeValues', function (Builder $builder) use ($code, $values) {
                    $builder->whereHas('attribute', fn (Builder $a) => $a->where('code', $code))
                        ->where(function (Builder $inner) use ($values) {
                            $inner->whereHas('option', fn (Builder $o) => $o->whereIn('value', $values))
                                ->orWhereIn('value_text', $values);
                        });
                });
            }
        }
    }

    /**
     * @return list<int>
     */
    private function categorySubtreeIds(Category $category): array
    {
        $ids = [$category->id];
        $children = Category::query()->where('parent_id', $category->id)->get();
        foreach ($children as $child) {
            $ids = array_merge($ids, $this->categorySubtreeIds($child));
        }

        return $ids;
    }
}
