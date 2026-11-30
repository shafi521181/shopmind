<?php

namespace App\Console\Commands;

use App\Services\Payments\PaymentReconciliationService;
use Illuminate\Console\Command;

class ReconcilePendingPaymentsCommand extends Command
{
    protected $signature = 'payments:reconcile-pending
                            {--limit= : Max attempts to process}
                            {--min-interval= : Minutes to skip recently reconciled attempts}';

    protected $description = 'Query providers for unresolved online payment attempts (bounded reconciliation)';

    public function handle(PaymentReconciliationService $reconcile): int
    {
        $limit = $this->option('limit');
        $minInterval = $this->option('min-interval');

        $result = $reconcile->reconcileDue(
            $limit !== null && $limit !== '' ? (int) $limit : null,
            $minInterval !== null && $minInterval !== '' ? (int) $minInterval : null,
        );

        $this->info(sprintf(
            'Payment reconcile: synced=%d skipped=%d failed=%d',
            $result['synced'],
            $result['skipped'],
            $result['failed'],
        ));

        foreach ($result['errors'] as $error) {
            $this->warn(sprintf(
                'attempt #%d [%s] %s',
                $error['attempt_id'],
                $error['code'] ?? 'error',
                $error['message'],
            ));
        }

        return $result['failed'] > 0 ? self::FAILURE : self::SUCCESS;
    }
}
