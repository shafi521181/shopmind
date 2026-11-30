<?php

namespace App\Jobs\Catalog;

use App\Models\CatalogBulkJob;
use App\Services\Catalog\CatalogTransferService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;

class ProcessCatalogImportJob implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    public int $timeout = 1200;

    public function __construct(public int $catalogBulkJobId) {}

    public function handle(CatalogTransferService $service): void
    {
        $job = CatalogBulkJob::query()->find($this->catalogBulkJobId);
        if (! $job) {
            return;
        }

        $service->process($job);
    }
}
