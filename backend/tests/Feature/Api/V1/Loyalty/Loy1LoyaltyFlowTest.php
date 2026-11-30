<?php

namespace Tests\Feature\Api\V1\Loyalty;

use App\Enums\PaymentStatus;
use App\Enums\StaffRole;
use App\Models\LoyaltyAccount;
use App\Models\LoyaltyLedgerEntry;
use App\Models\Order;
use App\Models\User;
use App\Services\Loyalty\LoyaltyService;
use App\Services\Loyalty\OrderLoyaltyService;
use App\Services\Loyalty\ReferralService;
use App\Support\Money;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class Loy1LoyaltyFlowTest extends TestCase
{
    use RefreshDatabase;

    public function test_customer_balance_ledger_and_referral_ownership(): void
    {
        $customer = User::factory()->create();
        $this->actingAs($customer);

        app(LoyaltyService::class)->earn($customer, 250, 'manual', 1, 'loy1-earn-1');

        $this->getJson('/api/v1/me/rewards')
            ->assertOk()
            ->assertJsonPath('data.loyalty.points_balance', 250);

        $this->getJson('/api/v1/me/rewards/loyalty/ledger')
            ->assertOk()
            ->assertJsonPath('data.data.0.points_delta', 250);

        $first = $this->postJson('/api/v1/me/rewards/referrals')->assertCreated()->json('data');
        $second = $this->postJson('/api/v1/me/rewards/referrals')->assertCreated()->json('data');
        $this->assertSame($first['code'], $second['code']);

        $this->postJson('/api/v1/me/rewards/referrals/attach', ['code' => $first['code']])
            ->assertStatus(422);

        $other = User::factory()->create();
        $this->actingAs($other);
        $this->postJson('/api/v1/me/rewards/referrals/attach', ['code' => $first['code']])
            ->assertOk();

        $this->getJson('/api/v1/me/rewards')
            ->assertOk()
            ->assertJsonPath('data.loyalty.points_balance', 0);
    }

    public function test_points_award_only_after_paid_and_idempotent(): void
    {
        $customer = User::factory()->create();
        $order = Order::query()->create([
            'order_number' => 'ORD-LOY-1',
            'idempotency_key' => 'loy-order-1',
            'user_id' => $customer->id,
            'status' => 'placed',
            'payment_status' => PaymentStatus::Pending->value,
            'fulfillment_status' => 'unfulfilled',
            'shipping_status' => 'pending',
            'currency_code' => 'BDT',
            'subtotal_amount_minor' => Money::toMinor(2000),
            'discount_amount_minor' => 0,
            'shipping_amount_minor' => 0,
            'tax_amount_minor' => 0,
            'total_amount_minor' => Money::toMinor(2000),
            'shipping_address_snapshot' => [
                'name' => 'A',
                'phone' => '01700000000',
                'line1' => '1 St',
                'district' => 'Dhaka',
                'division' => 'Dhaka',
            ],
            'placed_at' => now(),
        ]);

        $svc = app(OrderLoyaltyService::class);
        $svc->onPaymentVerified($order->fresh());
        $this->assertSame(0, (int) LoyaltyAccount::query()->where('user_id', $customer->id)->value('points_balance'));

        $order->payment_status = PaymentStatus::Paid;
        $order->save();

        $svc->onPaymentVerified($order->fresh());
        $svc->onPaymentVerified($order->fresh());

        $expected = (int) floor(Money::toMinor(2000) / 100) * (int) config('shopmind.commerce.rewards.points_per_100_minor', 1);
        $this->assertSame($expected, (int) LoyaltyAccount::query()->where('user_id', $customer->id)->value('points_balance'));
        $this->assertSame(1, LoyaltyLedgerEntry::query()->where('idempotency_key', 'order-earn-'.$order->id)->count());
    }

    public function test_referral_requires_paid_qualifying_order_not_signup(): void
    {
        $referrer = User::factory()->create();
        $referee = User::factory()->create();

        $this->actingAs($referrer);
        $code = $this->postJson('/api/v1/me/rewards/referrals')->assertCreated()->json('data.code');

        $this->actingAs($referee);
        $this->postJson('/api/v1/me/rewards/referrals/attach', ['code' => $code])->assertOk();

        $small = Order::query()->create([
            'order_number' => 'ORD-LOY-SMALL',
            'idempotency_key' => 'loy-small',
            'user_id' => $referee->id,
            'status' => 'placed',
            'payment_status' => PaymentStatus::Paid->value,
            'fulfillment_status' => 'unfulfilled',
            'shipping_status' => 'pending',
            'currency_code' => 'BDT',
            'subtotal_amount_minor' => Money::toMinor(100),
            'discount_amount_minor' => 0,
            'shipping_amount_minor' => 0,
            'tax_amount_minor' => 0,
            'total_amount_minor' => Money::toMinor(100),
            'shipping_address_snapshot' => [
                'name' => 'B',
                'phone' => '01700000001',
                'line1' => '2 St',
                'district' => 'Dhaka',
                'division' => 'Dhaka',
            ],
            'placed_at' => now(),
        ]);

        app(ReferralService::class)->qualify($small);
        $this->assertSame(0, (int) LoyaltyAccount::query()->where('user_id', $referrer->id)->value('points_balance'));

        $big = Order::query()->create([
            'order_number' => 'ORD-LOY-BIG',
            'idempotency_key' => 'loy-big',
            'user_id' => $referee->id,
            'status' => 'placed',
            'payment_status' => PaymentStatus::Paid->value,
            'fulfillment_status' => 'unfulfilled',
            'shipping_status' => 'pending',
            'currency_code' => 'BDT',
            'subtotal_amount_minor' => Money::toMinor(2000),
            'discount_amount_minor' => 0,
            'shipping_amount_minor' => 0,
            'tax_amount_minor' => 0,
            'total_amount_minor' => Money::toMinor(2000),
            'shipping_address_snapshot' => [
                'name' => 'B',
                'phone' => '01700000001',
                'line1' => '2 St',
                'district' => 'Dhaka',
                'division' => 'Dhaka',
            ],
            'placed_at' => now(),
        ]);

        app(OrderLoyaltyService::class)->onPaymentVerified($big->fresh());
        $reward = (int) config('shopmind.commerce.rewards.referral_reward_points', 100);
        $this->assertSame($reward, (int) LoyaltyAccount::query()->where('user_id', $referrer->id)->value('points_balance'));
    }

    public function test_staff_config_and_rbac_for_loyalty_manage(): void
    {
        $support = User::factory()->staff(StaffRole::Support)->create();
        $this->actingAs($support);
        $this->getJson('/api/v1/staff/rewards/config')->assertForbidden();

        $manager = User::factory()->staff(StaffRole::Manager)->create();
        $this->actingAs($manager);
        $this->getJson('/api/v1/staff/rewards/config')
            ->assertOk()
            ->assertJsonPath('data.min_redeem_points', (int) config('shopmind.commerce.rewards.min_redeem_points', 100));

        $this->patchJson('/api/v1/staff/rewards/config', [
            'min_redeem_points' => 150,
        ])->assertOk()->assertJsonPath('data.min_redeem_points', 150);
    }

    public function test_redeem_quote_caps_and_never_trusts_client_balance(): void
    {
        $customer = User::factory()->create();
        app(LoyaltyService::class)->earn($customer, 10_000, 'manual', 2, 'loy1-earn-2');

        $this->actingAs($customer);
        $quote = $this->postJson('/api/v1/me/rewards/loyalty/quote', [
            'subtotal_amount_minor' => Money::toMinor(1000),
        ])->assertOk()->json('data');

        $this->assertSame(10_000, $quote['available']);
        $this->assertLessThanOrEqual(Money::toMinor(500), $quote['max_redeemable']); // 50% default cap
        $this->assertGreaterThan(0, $quote['min_redeem']);
    }
}
