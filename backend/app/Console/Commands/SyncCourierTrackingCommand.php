<?php

namespace App\Console\Commands;

use App\Services\Shipping\CourierTrackingSyncService;
use Illuminate\Console\Command;

class SyncCourierTrackingCommand extends Command
{
    protected $signature = 'shipping:sync-tracking
                            {--limit= : Max shipments to process}
                            {--min-interval= : Minutes to skip recently synced shipments}';

    protected $description = 'Pull courier tracking for open Pathao/Steadfast shipments (bounded polling)';

    public function handle(CourierTrackingSyncService $sync): int
    {
        $limit = $this->option('limit');
        $minInterval = $this->option('min-interval');

        $result = $sync->syncDue(
            $limit !== null && $limit !== '' ? (int) $limit : null,
            $minInterval !== null && $minInterval !== '' ? (int) $minInterval : null,
        );

        $this->info(sprintf(
            'Courier tracking sync: synced=%d skipped=%d failed=%d',
            $result['synced'],
            $result['skipped'],
            $result['failed'],
        ));

        foreach ($result['errors'] as $error) {
            $this->warn(sprintf(
                'shipment #%d [%s] %s',
                $error['shipment_id'],
                $error['code'] ?? 'error',
                $error['message'],
            ));
        }

        return $result['failed'] > 0 ? self::FAILURE : self::SUCCESS;
    }
}
