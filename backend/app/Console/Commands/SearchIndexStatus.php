<?php

namespace App\Console\Commands;

use App\Jobs\IndexProductSearchDocument;
use App\Services\Search\ProductSearchIndexer;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Schema;

class SearchIndexStatus extends Command
{
    protected $signature = 'search:status';

    protected $description = 'Report product search document counts. Unmeasured values are Not available.';

    public function handle(ProductSearchIndexer $indexer): int
    {
        $status = $indexer->status();
        foreach ($status as $key => $value) {
            $this->line($key.'='.$value);
        }

        $failed = 'Not available';
        if (Schema::hasTable('failed_jobs')) {
            $failed = (string) \Illuminate\Support\Facades\DB::table('failed_jobs')
                ->where('payload', 'like', '%'.class_basename(IndexProductSearchDocument::class).'%')
                ->count();
        }
        $this->line('failed_indexing_jobs='.$failed);

        $rebuild = Cache::get('search.last_rebuild');
        $this->line('last_successful_rebuild='.($rebuild['finished_at'] ?? 'Not available'));
        $this->line('last_rebuild_duration_ms='.(isset($rebuild['duration_ms']) ? (string) $rebuild['duration_ms'] : 'Not available'));

        return self::SUCCESS;
    }
}
