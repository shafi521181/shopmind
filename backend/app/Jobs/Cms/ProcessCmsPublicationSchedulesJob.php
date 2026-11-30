<?php

namespace App\Jobs\Cms;

use App\Services\Cms\CmsPublicationScheduleService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;

class ProcessCmsPublicationSchedulesJob implements ShouldQueue
{
    use Queueable;

    public function handle(CmsPublicationScheduleService $schedules): void
    {
        $schedules->processDue();
    }
}
