<?php

namespace App\Services\Finance;

use App\Models\Order;
use App\Models\OrderItem;
use App\Support\FinanceDate;
use Illuminate\Support\Facades\DB;

class ProfitabilityService
{
    /**
     * @return array<string, mixed>
     */
    public function estimate(?string $from = null, ?string $to = null, string $channel = 'all'): array
    {
        $window = FinanceDate::dayWindow($from, $to);

        $orders = Order::query()
            ->whereBetween('placed_at', [$window['start'], $window['end']])
            ->where('status', '!=', 'cancelled');

        if ($channel !== 'all') {
            $orders->where('channel', $channel);
        }

        $orderIds = $orders->pluck('id');
        $revenue = (int) Order::query()->whereIn('id', $orderIds)->sum('total_amount_minor');

        $items = OrderItem::query()
            ->whereIn('order_id', $orderIds)
            ->with('variant:id,cost_amount_minor')
            ->get();

        $cogs = 0;
        $missingCostLines = 0;
        foreach ($items as $item) {
            $cost = $item->variant?->cost_amount_minor;
            if ($cost === null) {
                $missingCostLines++;

                continue;
            }
            $cogs += (int) $cost * (int) $item->quantity;
        }

        return [
            'timezone' => $window['timezone'],
            'from' => $window['start']->timezone($window['timezone'])->toDateString(),
            'to' => $window['end']->timezone($window['timezone'])->toDateString(),
            'channel' => $channel,
            'revenue_amount_minor' => $revenue,
            'estimated_cogs_amount_minor' => $cogs,
            'gross_profit_minor' => $revenue - $cogs,
            'cost_coverage' => [
                'lines_missing_cost' => $missingCostLines,
                'complete' => $missingCostLines === 0,
            ],
            'assumptions' => [
                'Revenue uses order totals in window (GMV), not settlements.',
                'COGS uses product_variants.cost_amount_minor only — never invents supplier costs.',
                'When cost missing, COGS understates and gross_profit is incomplete.',
            ],
            'sources' => [
                'revenue_amount_minor' => 'orders.total_amount_minor',
                'estimated_cogs_amount_minor' => 'order_items.quantity * product_variants.cost_amount_minor',
            ],
        ];
    }
}
