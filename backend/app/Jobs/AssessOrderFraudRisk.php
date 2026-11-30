<?php

namespace App\Jobs;

use App\Models\Order;
use App\Services\Ai\Fraud\OrderFraudRiskService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;

class AssessOrderFraudRisk implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 3;

    public function __construct(public readonly int $orderId) {}

    public function backoff(): array
    {
        return [5, 15, 45];
    }

    public function handle(OrderFraudRiskService $fraud): void
    {
        $order = Order::query()->find($this->orderId);
        if ($order === null) {
            return;
        }

        $fraud->assess($order);
    }
}
