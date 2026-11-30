<?php

namespace App\Jobs;

use App\Models\Product;
use App\Services\Search\Visual\VisualSearchService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;

class IndexProductImageFeatures implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 3;

    public function __construct(public readonly int $productId) {}

    public function backoff(): array
    {
        return [5, 15, 45];
    }

    public function handle(VisualSearchService $visual): void
    {
        $product = Product::query()->withTrashed()->find($this->productId);
        if ($product === null) {
            $visual->remove($this->productId);

            return;
        }

        $visual->syncProduct($product);
    }
}
