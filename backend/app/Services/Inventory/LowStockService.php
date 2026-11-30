<?php

namespace App\Services\Inventory;

use App\Models\InventoryAlert;
use App\Models\InventoryBalance;

class LowStockService
{
    public function __construct(
        private readonly InventoryEventPublisher $events,
    ) {}

    public function evaluate(InventoryBalance $balance): ?InventoryAlert
    {
        $available = $balance->available();
        $point = $balance->reorder_point;

        if ($point === null) {
            if ($available === 0) {
                return $this->openAlert($balance, 'out_of_stock', 0, $available);
            }

            return null;
        }

        if ($available <= 0) {
            return $this->openAlert($balance, 'out_of_stock', $point, $available);
        }

        if ($available <= $point) {
            return $this->openAlert($balance, 'low_stock', $point, $available);
        }

        // Resolve open alerts when recovered
        InventoryAlert::query()
            ->where('warehouse_id', $balance->warehouse_id)
            ->where('product_variant_id', $balance->product_variant_id)
            ->where('status', 'open')
            ->update([
                'status' => 'resolved',
                'resolved_at' => now(),
            ]);

        return null;
    }

    /**
     * @return list<array{warehouse_id: int, product_variant_id: int, available_to_sell: int, reorder_point: int|null, suggested_quantity: int}>
     */
    public function replenishmentSuggestions(?int $warehouseId = null): array
    {
        $query = InventoryBalance::query()
            ->whereNotNull('reorder_point')
            ->orderBy('warehouse_id');

        if ($warehouseId) {
            $query->where('warehouse_id', $warehouseId);
        }

        $suggestions = [];
        foreach ($query->get() as $balance) {
            $available = $balance->available();
            if ($available > (int) $balance->reorder_point) {
                continue;
            }

            $suggested = (int) ($balance->reorder_quantity ?? max(1, (int) $balance->reorder_point - $available));
            // Prefer covering shortfall vs incoming (incoming is not sellable but reduces need)
            $netNeed = max(0, $suggested - (int) $balance->incoming);

            if ($netNeed < 1) {
                continue;
            }

            $suggestions[] = [
                'warehouse_id' => $balance->warehouse_id,
                'product_variant_id' => $balance->product_variant_id,
                'available_to_sell' => $available,
                'incoming' => (int) $balance->incoming,
                'reorder_point' => (int) $balance->reorder_point,
                'suggested_quantity' => $netNeed,
            ];
        }

        return $suggestions;
    }

    private function openAlert(InventoryBalance $balance, string $type, int $threshold, int $available): InventoryAlert
    {
        $existing = InventoryAlert::query()
            ->where('warehouse_id', $balance->warehouse_id)
            ->where('product_variant_id', $balance->product_variant_id)
            ->where('type', $type)
            ->where('status', 'open')
            ->first();

        if ($existing) {
            $existing->update([
                'available_at_trigger' => $available,
                'threshold' => $threshold,
            ]);

            return $existing;
        }

        $alert = InventoryAlert::query()->create([
            'warehouse_id' => $balance->warehouse_id,
            'product_variant_id' => $balance->product_variant_id,
            'type' => $type,
            'threshold' => $threshold,
            'available_at_trigger' => $available,
            'status' => 'open',
            'triggered_at' => now(),
        ]);

        $this->events->publish('inventory.alert.'.$type, [
            'alert_id' => $alert->id,
            'warehouse_id' => $balance->warehouse_id,
            'product_variant_id' => $balance->product_variant_id,
            'available_to_sell' => $available,
            'threshold' => $threshold,
        ]);

        return $alert;
    }
}
