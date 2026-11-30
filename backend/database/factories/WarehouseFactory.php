<?php

namespace Database\Factories;

use App\Models\Warehouse;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Warehouse>
 */
class WarehouseFactory extends Factory
{
    protected $model = Warehouse::class;

    public function definition(): array
    {
        return [
            'code' => 'WH-'.strtoupper(fake()->unique()->bothify('??#')),
            'name' => 'Demo Warehouse '.fake()->city(),
            'status' => 'active',
            'division' => 'Dhaka',
            'district' => 'Dhaka',
            'is_default' => false,
        ];
    }
}
