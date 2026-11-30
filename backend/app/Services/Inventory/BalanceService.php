<?php

namespace App\Services\Inventory;

use App\Exceptions\DomainException;
use App\Models\InventoryBalance;
use App\Models\WarehouseBin;

class BalanceService
{
    /**
     * Lock (or create then lock) the authoritative balance row.
     * Must be called inside an open DB transaction.
     */
    public function lockOrCreate(int $warehouseId, int $variantId, ?int $binId = null): InventoryBalance
    {
        if ($binId !== null) {
            $bin = WarehouseBin::query()->find($binId);
            if (! $bin || (int) $bin->warehouse_id !== $warehouseId) {
                throw new DomainException('Bin does not belong to warehouse.', 422, 'invalid_bin');
            }
        }

        $query = InventoryBalance::query()
            ->where('warehouse_id', $warehouseId)
            ->where('product_variant_id', $variantId);

        if ($binId === null) {
            $query->whereNull('warehouse_bin_id');
        } else {
            $query->where('warehouse_bin_id', $binId);
        }

        /** @var InventoryBalance|null $balance */
        $balance = $query->lockForUpdate()->first();

        if ($balance) {
            return $balance;
        }

        // Create then re-lock to avoid races on first insert.
        InventoryBalance::query()->create([
            'warehouse_id' => $warehouseId,
            'warehouse_bin_id' => $binId,
            'product_variant_id' => $variantId,
            'on_hand' => 0,
            'reserved' => 0,
            'damaged' => 0,
            'quarantine' => 0,
            'blocked' => 0,
            'incoming' => 0,
        ]);

        $balance = $query->lockForUpdate()->first();
        if (! $balance) {
            throw new DomainException('Unable to acquire inventory balance lock.', 500, 'balance_lock_failed');
        }

        return $balance;
    }

    public function assertAvailable(InventoryBalance $balance, int $quantity): void
    {
        if ($quantity < 1) {
            throw new DomainException('Quantity must be at least 1.', 422, 'invalid_quantity');
        }

        if ($balance->available() < $quantity) {
            throw new DomainException(
                'Insufficient available stock to fulfill this request.',
                422,
                'insufficient_stock',
                [
                    'available' => [$balance->available()],
                    'requested' => [$quantity],
                ],
            );
        }
    }
}
