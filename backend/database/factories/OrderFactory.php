<?php

namespace Database\Factories;

use App\Models\Order;
use App\Models\User;
use App\Support\Money;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Order>
 */
class OrderFactory extends Factory
{
    protected $model = Order::class;

    public function definition(): array
    {
        $subtotal = Money::toMinor(fake()->numberBetween(1000, 20000));

        return [
            'order_number' => 'ORD-'.now()->format('Ymd').'-'.fake()->unique()->numerify('######'),
            'user_id' => User::factory(),
            'guest_email' => null,
            'status' => 'placed',
            'payment_status' => 'pending',
            'fulfillment_status' => 'unfulfilled',
            'shipping_status' => 'pending',
            'currency_code' => 'BDT',
            'subtotal_amount_minor' => $subtotal,
            'shipping_amount_minor' => Money::toMinor(80),
            'discount_amount_minor' => 0,
            'tax_amount_minor' => 0,
            'total_amount_minor' => $subtotal + Money::toMinor(80),
            'shipping_address_snapshot' => [
                'name' => 'Demo Recipient',
                'phone' => '01700000000',
                'line1' => '123 Fiction Road',
                'district' => 'Dhaka',
                'division' => 'Dhaka',
                'country_code' => 'BD',
            ],
            'shipping_method_code' => 'standard',
            'payment_method_code' => 'cod',
            'placed_at' => now(),
        ];
    }
}
