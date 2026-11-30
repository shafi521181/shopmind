<?php

namespace App\Console\Commands;

use App\Services\Cms\CmsPublicationScheduleService;
use Illuminate\Console\Command;

class CmsProcessSchedulesCommand extends Command
{
    protected $signature = 'cms:process-schedules';

    protected $description = 'Process due CMS publication schedules (idempotent)';

    public function handle(CmsPublicationScheduleService $schedules): int
    {
        $result = $schedules->processDue();
        $this->info(sprintf(
            'CMS schedules: processed=%d failed=%d skipped=%d',
            $result['processed'],
            $result['failed'],
            $result['skipped'],
        ));

        return self::SUCCESS;
    }
}
