<?php

namespace App\Console\Commands;

use App\Services\Search\ProductSearchIndexer;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Cache;

class ReindexProductSearch extends Command
{
    protected $signature = 'search:reindex-products
        {--dry-run : Report what would change without writing}
        {--product= : Rebuild one product id}
        {--chunk=100 : Products per batch}
        {--keep-stale : Leave documents whose products were not visited}';

    protected $description = 'Rebuild product search documents from the catalog. Does not change products.';

    public function handle(ProductSearchIndexer $indexer): int
    {
        $started = microtime(true);
        $productId = $this->option('product') !== null ? (int) $this->option('product') : null;
        $report = $indexer->rebuild(
            $productId,
            max(1, (int) $this->option('chunk')),
            (bool) $this->option('dry-run'),
            ! (bool) $this->option('keep-stale'),
        );

        $this->line('indexed='.$report['indexed'].' unchanged='.$report['unchanged'].' removed='.$report['removed'].' failed='.count($report['failed']));
        foreach ($report['failed'] as $failure) {
            $this->error('product '.$failure['product_id'].': '.$failure['error']);
        }

        if (! $this->option('dry-run')) {
            Cache::forever('search.last_rebuild', [
                'finished_at' => now()->toIso8601String(),
                'duration_ms' => (int) ((microtime(true) - $started) * 1000),
                'indexed' => $report['indexed'],
                'failed' => count($report['failed']),
            ]);
        }

        return $report['failed'] === [] ? self::SUCCESS : self::FAILURE;
    }
}
