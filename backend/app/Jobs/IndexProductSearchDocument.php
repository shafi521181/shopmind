<?php

namespace App\Jobs;

use App\Models\Product;
use App\Services\Search\ProductSearchIndexer;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Carbon;

class IndexProductSearchDocument implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 3;

    public function __construct(
        public readonly int $productId,
        public readonly ?string $observedAt = null,
    ) {}

    public function handle(ProductSearchIndexer $indexer): void
    {
        $product = Product::query()->withTrashed()->find($this->productId);
        if ($product === null) {
            $indexer->remove($this->productId);

            return;
        }

        $indexer->sync($product, $this->observedAt ? Carbon::parse($this->observedAt) : null);
    }
}
