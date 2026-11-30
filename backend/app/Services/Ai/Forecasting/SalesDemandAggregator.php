<?php

namespace App\Services\Ai\Forecasting;

use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

/**
 * Aggregates eligible historical sales for demand forecasting.
 *
 * Eligibility (documented):
 * - Exclude order status: cancelled, returned
 * - Exclude payment_status: pending (unpaid), failed, refunded
 * - Include paid, authorized, partially_refunded
 * - Net units = max(0, quantity - quantity_cancelled)
 * - Warehouse isolation via orders.warehouse_id (null = unassigned bucket)
 */
class SalesDemandAggregator
{
    /**
     * @return array{
     *   daily: array<string, int>,
     *   eligible_units: int,
     *   selling_days_with_demand: int,
     *   order_ids: list<int>
     * }
     */
    public function dailyUnits(
        int $variantId,
        ?int $warehouseId,
        CarbonImmutable $windowStart,
        CarbonImmutable $windowEnd,
    ): array {
        $rows = DB::table('order_items as oi')
            ->join('orders as o', 'o.id', '=', 'oi.order_id')
            ->where('oi.product_variant_id', $variantId)
            ->whereBetween('o.placed_at', [$windowStart, $windowEnd])
            ->whereNotIn('o.status', ['cancelled', 'returned'])
            ->whereNotIn('o.payment_status', ['pending', 'failed', 'refunded'])
            ->when(
                $warehouseId === null,
                fn ($q) => $q->whereNull('o.warehouse_id'),
                fn ($q) => $q->where('o.warehouse_id', $warehouseId),
            )
            ->select([
                'o.id as order_id',
                'o.placed_at',
                'oi.quantity',
                'oi.quantity_cancelled',
            ])
            ->get();

        $daily = [];
        $orderIds = [];
        foreach ($rows as $row) {
            $net = max(0, (int) $row->quantity - (int) ($row->quantity_cancelled ?? 0));
            if ($net < 1) {
                continue;
            }
            $date = CarbonImmutable::parse($row->placed_at)->toDateString();
            $daily[$date] = ($daily[$date] ?? 0) + $net;
            $orderIds[] = (int) $row->order_id;
        }

        return [
            'daily' => $daily,
            'eligible_units' => (int) array_sum($daily),
            'selling_days_with_demand' => count(array_filter($daily, fn (int $u) => $u > 0)),
            'order_ids' => array_values(array_unique($orderIds)),
        ];
    }
}
