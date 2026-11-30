<?php

namespace App\Jobs;

use App\Services\Commerce\AbandonedCart\AbandonedCartRecoveryService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldBeUnique;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;

class SendAbandonedCartRecoveryJob implements ShouldBeUnique, ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 3;

    public int $uniqueFor = 3600;

    public function __construct(
        public readonly int $cartId,
        public readonly int $attemptNo,
        public readonly ?string $plainToken = null,
    ) {}

    public function uniqueId(): string
    {
        return 'abandoned-cart-recovery-'.$this->cartId.'-'.$this->attemptNo;
    }

    public function backoff(): array
    {
        return [10, 30, 90];
    }

    public function handle(AbandonedCartRecoveryService $recovery): void
    {
        $recovery->deliver($this->cartId, $this->attemptNo, $this->plainToken);
    }
}
