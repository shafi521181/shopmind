<?php

namespace App\Console\Commands;

use App\Services\Commerce\AbandonedCart\AbandonedCartRecoveryService;
use Illuminate\Console\Command;

class QueueAbandonedCartRecoveryCommand extends Command
{
    protected $signature = 'commerce:queue-abandoned-cart-recovery
                            {--limit= : Max carts to scan}';

    protected $description = 'Queue abandoned cart recovery emails for eligible idle carts (mock mail by default)';

    public function handle(AbandonedCartRecoveryService $recovery): int
    {
        if (! (bool) config('shopmind.abandoned_cart.enabled', true)) {
            $this->warn('Abandoned cart recovery is disabled.');

            return self::SUCCESS;
        }

        $limit = $this->option('limit');
        $result = $recovery->queueDue(
            $limit !== null && $limit !== '' ? (int) $limit : null,
        );

        $this->info(sprintf(
            'Abandoned cart recovery: scanned=%d queued=%d skipped=%d transport=%s',
            $result['scanned'],
            $result['queued'],
            $result['skipped'],
            (string) config('shopmind.abandoned_cart.transport', 'mock'),
        ));

        return self::SUCCESS;
    }
}
