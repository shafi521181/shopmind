<?php

namespace App\Services\Search;

use App\Jobs\IndexProductEmbedding;
use App\Models\Product;
use App\Models\ProductSearchDocument;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class ProductSearchIndexer
{
    public function __construct(private readonly ProductSearchDocumentBuilder $builder) {}

    public function sync(Product $product, ?Carbon $observedAt = null): string
    {
        if ($observedAt !== null && $product->updated_at !== null && $product->updated_at->gt($observedAt)) {
            return 'stale_job_skipped';
        }

        if ($product->trashed() || ! $this->builder->eligible($product)) {
            $this->remove($product->id);

            return 'removed';
        }

        $document = $this->builder->build($product);

        $result = DB::transaction(function () use ($product, $document) {
            $locked = Product::query()->whereKey($product->id)->lockForUpdate()->first();
            if ($locked === null || $locked->updated_at === null || ($product->updated_at !== null && $locked->updated_at->gt($product->updated_at))) {
                return 'concurrent_skipped';
            }

            $existing = ProductSearchDocument::query()->where('product_id', $product->id)->lockForUpdate()->first();
            if ($existing && $existing->content_hash === $document['content_hash']) {
                $existing->forceFill([
                    'source_updated_at' => $product->updated_at,
                    'indexed_at' => now(),
                ])->save();

                return 'unchanged';
            }

            ProductSearchDocument::query()->updateOrCreate(
                ['product_id' => $product->id],
                [
                    ...$document,
                    'document_version' => ($existing->document_version ?? 0) + 1,
                    'source_updated_at' => $product->updated_at,
                    'indexed_at' => now(),
                ],
            );

            return 'indexed';
        });

        if (in_array($result, ['indexed', 'unchanged'], true)) {
            $this->queueEmbedding($product->id);
        }

        return $result;
    }

    public function remove(int $productId): void
    {
        ProductSearchDocument::query()->where('product_id', $productId)->delete();
        app(SemanticCandidateRetriever::class)->remove($productId);
    }

    private function queueEmbedding(int $productId): void
    {
        if (! (bool) config('shopmind.ai.search.semantic_enabled', false)) {
            return;
        }

        IndexProductEmbedding::dispatch($productId)->afterCommit();
    }

    /**
     * @return array{indexed: int, removed: int, unchanged: int, failed: list<array{product_id: int, error: string}>}
     */
    public function rebuild(?int $productId = null, int $chunk = 100, bool $dryRun = false, bool $cleanup = true): array
    {
        $report = ['indexed' => 0, 'removed' => 0, 'unchanged' => 0, 'failed' => []];

        $query = Product::query()->withTrashed()->orderBy('id');
        if ($productId !== null) {
            $query->whereKey($productId);
        }

        $query->chunkById($chunk, function ($products) use (&$report, $dryRun) {
            foreach ($products as $product) {
                if ($dryRun) {
                    $report[$this->builder->eligible($product) && ! $product->trashed() ? 'indexed' : 'removed']++;

                    continue;
                }

                try {
                    $result = $this->sync($product);
                    if ($result === 'removed') {
                        $report['removed']++;
                    } elseif ($result === 'unchanged') {
                        $report['unchanged']++;
                    } else {
                        $report['indexed']++;
                    }
                } catch (\Throwable $exception) {
                    $report['failed'][] = [
                        'product_id' => $product->id,
                        'error' => $exception->getMessage(),
                    ];
                }
            }
        });

        if ($cleanup && $productId === null && ! $dryRun && Schema::hasTable('products')) {
            ProductSearchDocument::query()
                ->whereNotIn('product_id', Product::query()->withTrashed()->select('id'))
                ->delete();
        }

        return $report;
    }

    /**
     * @return array<string, int|string>
     */
    public function status(): array
    {
        $eligibleQuery = Product::query()->published()
            ->where(function ($query) {
                $query->whereNull('search_visibility')->orWhere('search_visibility', true);
            })
            ->where(function ($query) {
                $query->whereNull('category_id')
                    ->orWhereHas('category', fn ($category) => $category->where('is_active', true));
            })
            ->where(function ($query) {
                $query->whereNull('brand_id')
                    ->orWhereHas('brand', fn ($brand) => $brand->where('is_active', true));
            });

        $eligible = (clone $eligibleQuery)->count();
        $indexed = ProductSearchDocument::query()->count();
        $missing = (clone $eligibleQuery)
            ->whereNotIn('id', ProductSearchDocument::query()->select('product_id'))
            ->count();
        $stale = DB::table('product_search_documents as d')
            ->leftJoin('products as p', 'p.id', '=', 'd.product_id')
            ->where(function ($query) {
                $query->whereNull('p.id')
                    ->orWhereNotNull('p.deleted_at')
                    ->orWhere('p.status', '!=', 'published')
                    ->orWhereNull('p.published_at')
                    ->orWhereColumn('p.updated_at', '>', 'd.source_updated_at');
            })
            ->count();

        return [
            'eligible_products' => $eligible,
            'indexed_documents' => $indexed,
            'missing_documents' => $missing,
            'stale_documents' => $stale,
            'document_version' => (int) ProductSearchDocument::query()->max('document_version'),
        ];
    }
}
