<?php

namespace App\Jobs;

use App\Services\Ai\Forecasting\DemandForecastService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;

class GenerateDemandForecastBatch implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 3;

    public function __construct(
        public readonly ?int $warehouseId = null,
        public readonly ?int $variantId = null,
    ) {}

    public function backoff(): array
    {
        return [10, 30, 90];
    }

    public function handle(DemandForecastService $forecasts): void
    {
        $forecasts->generateBatch($this->warehouseId, $this->variantId);
    }
}
