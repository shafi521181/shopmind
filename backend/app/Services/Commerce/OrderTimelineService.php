<?php

namespace App\Services\Commerce;

use App\Models\Order;
use App\Models\OrderStatusHistory;
use App\Models\User;

class OrderTimelineService
{
    public function record(
        Order $order,
        string $field,
        ?string $from,
        string $to,
        ?User $actor = null,
        ?string $note = null,
    ): OrderStatusHistory {
        return OrderStatusHistory::query()->create([
            'order_id' => $order->id,
            'field' => $field,
            'from_value' => $from,
            'to_value' => $to,
            'note' => $note,
            'changed_by' => $actor?->id,
            'changed_at' => now(),
        ]);
    }
}
