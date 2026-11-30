<?php

namespace App\Jobs;

use App\Models\Product;
use App\Services\Search\SemanticCandidateRetriever;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;

class IndexProductEmbedding implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 3;

    public function __construct(public readonly int $productId) {}

    public function handle(SemanticCandidateRetriever $semantic): void
    {
        $product = Product::query()->withTrashed()->find($this->productId);
        if ($product === null) {
            $semantic->remove($this->productId);

            return;
        }

        $semantic->syncProduct($product);
    }
}
