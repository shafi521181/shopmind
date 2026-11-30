<?php

namespace Database\Factories;

use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use App\Support\Money;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Product>
 */
class ProductFactory extends Factory
{
    protected $model = Product::class;

    public function definition(): array
    {
        $name = 'Demo '.fake()->unique()->words(3, true);
        $price = Money::toMinor(fake()->numberBetween(500, 25000));

        return [
            'brand_id' => Brand::factory(),
            'category_id' => Category::factory(),
            'name' => ucwords($name),
            'slug' => Str::slug($name).'-'.fake()->unique()->numerify('####'),
            'status' => 'published',
            'summary' => 'Fictional catalog product for local development.',
            'description' => 'This product is synthetic seed data and does not represent a live offer.',
            'seo_title' => null,
            'seo_description' => null,
            'seo_keywords' => null,
            'currency_code' => 'BDT',
            'default_price_amount_minor' => $price,
            'is_featured' => fake()->boolean(20),
            'published_at' => now(),
        ];
    }

    public function draft(): static
    {
        return $this->state(fn () => [
            'status' => 'draft',
            'published_at' => null,
        ]);
    }

    public function archived(): static
    {
        return $this->state(fn () => [
            'status' => 'archived',
        ]);
    }
}
