<?php

namespace App\Support;

use App\Models\ProductVariant;
use Illuminate\Database\Eloquent\Builder as EloquentBuilder;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;

/**
 * Public stock status derived from inventory balances (InventoryBalance::available() rule,
 * summed across warehouses). Quantities are never exposed publicly — only the status.
 */
final class StockStatus
{
    /** Same default the staff directory uses when a product has no low_stock_threshold. */
    public const DEFAULT_LOW_STOCK_THRESHOLD = 5;

    public const IN_STOCK = 'in_stock';

    public const LOW_STOCK = 'low_stock';

    public const OUT_OF_STOCK = 'out_of_stock';

    /** @var list<string> */
    public const VALUES = [self::IN_STOCK, self::LOW_STOCK, self::OUT_OF_STOCK];

    public static function forQuantity(int $available, ?int $threshold): string
    {
        if ($available <= 0) {
            return self::OUT_OF_STOCK;
        }

        return $available <= ($threshold ?? self::DEFAULT_LOW_STOCK_THRESHOLD) ? self::LOW_STOCK : self::IN_STOCK;
    }

    /** Requires `inventoryBalances` to be loaded on the variant. */
    public static function variantAvailable(ProductVariant $variant): int
    {
        return (int) $variant->inventoryBalances->sum(fn ($balance) => $balance->available());
    }

    /**
     * Correlated subquery: sellable units across a product's active variants (outer table `products`).
     */
    public static function productAvailableSubquery(): Builder
    {
        $unit = '(COALESCE(ib.on_hand, 0) - COALESCE(ib.reserved, 0) - COALESCE(ib.damaged, 0)'
            .' - COALESCE(ib.quarantine, 0) - COALESCE(ib.blocked, 0))';

        return DB::table('inventory_balances as ib')
            ->join('product_variants as pv', 'pv.id', '=', 'ib.product_variant_id')
            ->whereColumn('pv.product_id', 'products.id')
            ->where('pv.status', 'active')
            ->whereNull('pv.deleted_at')
            ->selectRaw("COALESCE(SUM(CASE WHEN {$unit} > 0 THEN {$unit} ELSE 0 END), 0)");
    }

    /**
     * @param  list<string>  $statuses
     */
    public static function applyFilter(EloquentBuilder $query, array $statuses): void
    {
        $statuses = array_values(array_intersect(self::VALUES, $statuses));
        if ($statuses === []) {
            $query->whereRaw('1 = 0');

            return;
        }

        $threshold = DB::raw('COALESCE(products.low_stock_threshold, '.self::DEFAULT_LOW_STOCK_THRESHOLD.')');

        $query->where(function (EloquentBuilder $any) use ($statuses, $threshold) {
            foreach ($statuses as $status) {
                $available = self::productAvailableSubquery();
                match ($status) {
                    self::OUT_OF_STOCK => $any->orWhere($available, '<=', 0),
                    self::LOW_STOCK => $any->orWhere(fn (EloquentBuilder $low) => $low
                        ->where($available, '>', 0)
                        ->where(self::productAvailableSubquery(), '<=', $threshold)),
                    self::IN_STOCK => $any->orWhere($available, '>', $threshold),
                };
            }
        });
    }
}
