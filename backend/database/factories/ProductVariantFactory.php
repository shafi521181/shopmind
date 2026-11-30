<?php

namespace Database\Factories;

use App\Models\Product;
use App\Models\ProductVariant;
use App\Support\Money;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<ProductVariant>
 */
class ProductVariantFactory extends Factory
{
    protected $model = ProductVariant::class;

    public function definition(): array
    {
        $price = Money::toMinor(fake()->numberBetween(500, 25000));

        return [
            'product_id' => Product::factory(),
            'sku' => 'SKU-'.strtoupper(fake()->unique()->bothify('??###??')),
            'name' => 'Default',
            'status' => 'active',
            'currency_code' => 'BDT',
            'price_amount_minor' => $price,
            'compare_at_amount_minor' => null,
            'is_default' => true,
        ];
    }
}
