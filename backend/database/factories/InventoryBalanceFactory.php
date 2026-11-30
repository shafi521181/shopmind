<?php

namespace Database\Factories;

use App\Models\InventoryBalance;
use App\Models\ProductVariant;
use App\Models\Warehouse;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<InventoryBalance>
 */
class InventoryBalanceFactory extends Factory
{
    protected $model = InventoryBalance::class;

    public function definition(): array
    {
        $onHand = fake()->numberBetween(0, 50);

        return [
            'warehouse_id' => Warehouse::factory(),
            'warehouse_bin_id' => null,
            'product_variant_id' => ProductVariant::factory(),
            'on_hand' => $onHand,
            'reserved' => 0,
            'damaged' => 0,
            'quarantine' => 0,
            'blocked' => 0,
            'incoming' => 0,
            'reorder_point' => null,
            'reorder_quantity' => null,
        ];
    }
}
