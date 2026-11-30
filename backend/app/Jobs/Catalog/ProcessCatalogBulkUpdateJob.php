<?php

namespace App\Jobs\Catalog;

use App\Models\CatalogBulkJob;
use App\Services\Catalog\BulkProductUpdateService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;

class ProcessCatalogBulkUpdateJob implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public int $catalogBulkJobId,
    ) {}

    public function handle(BulkProductUpdateService $service): void
    {
        $job = CatalogBulkJob::query()->find($this->catalogBulkJobId);
        if (! $job) {
            return;
        }

        $service->process($job);
    }
}
