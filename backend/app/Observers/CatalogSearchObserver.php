<?php

namespace App\Observers;

use App\Jobs\IndexProductSearchDocument;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Services\Search\ProductSearchIndexer;
use App\Services\Search\Visual\VisualSearchService;

class CatalogSearchObserver
{
    public function __construct(
        private readonly ProductSearchIndexer $indexer,
        private readonly VisualSearchService $visual,
    ) {}

    public function savedProduct(Product $product): void
    {
        $this->syncNow($product);
    }

    public function deletedProduct(Product $product): void
    {
        $this->indexer->remove($product->id);
        $this->visual->remove($product->id);
        $this->queue($product);
    }

    public function restoredProduct(Product $product): void
    {
        $this->syncNow($product);
    }

    public function savedVariant(ProductVariant $variant): void
    {
        if (! $variant->wasRecentlyCreated && ! $variant->wasChanged(['name', 'sku', 'status'])) {
            return;
        }

        $product = $variant->product;
        if ($product) {
            $this->syncNow($product);
        }
    }

    public function deletedVariant(ProductVariant $variant): void
    {
        $product = $variant->product;
        if ($product) {
            $this->syncNow($product);
        }
    }

    public function savedCategory(Category $category): void
    {
        if (! $category->wasRecentlyCreated && ! $category->wasChanged(['name', 'is_active', 'parent_id'])) {
            return;
        }

        Product::query()->where('category_id', $category->id)->orderBy('id')->each(fn (Product $product) => $this->syncNow($product));
    }

    public function savedBrand(Brand $brand): void
    {
        if (! $brand->wasRecentlyCreated && ! $brand->wasChanged(['name', 'is_active'])) {
            return;
        }

        Product::query()->where('brand_id', $brand->id)->orderBy('id')->each(fn (Product $product) => $this->syncNow($product));
    }

    private function syncNow(Product $product): void
    {
        $this->indexer->sync($product);
        $this->queue($product);
    }

    private function queue(Product $product): void
    {
        if (! $product->isPubliclyVisible()) {
            $this->visual->remove($product->id);

            return;
        }

        IndexProductSearchDocument::dispatch($product->id, $product->updated_at?->toIso8601String())->afterCommit();
        $this->visual->queueIndex($product->id);
    }
}
