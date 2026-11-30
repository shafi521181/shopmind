<?php

namespace App\Console\Commands;

use App\Services\Cms\CmsSectionSchemaSync;
use Illuminate\Console\Command;

class CmsSyncSectionSchemasCommand extends Command
{
    protected $signature = 'cms:sync-section-schemas';

    protected $description = 'Upsert Checkpoint B section registry definitions into cms_section_schemas';

    public function handle(CmsSectionSchemaSync $sync): int
    {
        $count = $sync->sync();
        $this->info("Synced {$count} section schema definition(s).");

        return self::SUCCESS;
    }
}
