<?php

namespace Tests\Feature\Api\V1\Ai;

use App\Enums\StaffRole;
use App\Jobs\AssessOrderFraudRisk;
use App\Models\Order;
use App\Models\OrderFraudAssessment;
use App\Models\PaymentAttempt;
use App\Models\User;
use App\Services\Ai\Fraud\OrderFraudRiskScorer;
use App\Services\Ai\Fraud\OrderFraudRiskService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;
use Tests\TestCase;

class AiFraud1OrderRiskTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config([
            'shopmind.ai.live_calls_authorized' => false,
            'shopmind.ai.fraud.enabled' => true,
            'shopmind.ai.fraud.ruleset_version' => 'ai-fraud-1.0',
            'shopmind.ai.fraud.bands.medium' => 30,
            'shopmind.ai.fraud.bands.high' => 60,
            'shopmind.ai.fraud.thresholds.velocity_1h_medium' => 3,
            'shopmind.ai.fraud.thresholds.velocity_1h_high' => 5,
            'shopmind.ai.fraud.thresholds.duplicate_checkout_15m' => 2,
            'shopmind.ai.fraud.thresholds.value_absolute_minor' => 5_000_000,
            'shopmind.ai.fraud.thresholds.cod_high_minor' => 3_000_000,
            'shopmind.ai.fraud.thresholds.new_account_hours' => 24,
            'shopmind.ai.fraud.thresholds.new_account_high_minor' => 2_000_000,
            'shopmind.ai.fraud.weights.failed_payment_each' => 15,
            'shopmind.ai.fraud.weights.failed_payments_cap' => 30,
            'shopmind.ai.fraud.weights.velocity_1h' => 20,
            'shopmind.ai.fraud.weights.velocity_1h_high' => 35,
            'shopmind.ai.fraud.weights.duplicate_checkout' => 25,
            'shopmind.ai.fraud.weights.unusual_value' => 25,
            'shopmind.ai.fraud.weights.cod_high_value' => 15,
            'shopmind.ai.fraud.weights.new_account_high_value' => 20,
            'shopmind.ai.fraud.weights.missing_phone' => 5,
        ]);
        Http::fake();
    }

    public function test_scorer_is_deterministic_and_explainable(): void
    {
        $user = User::factory()->create(['created_at' => now()->subDays(30)]);
        $order = Order::factory()->create([
            'user_id' => $user->id,
            'total_amount_minor' => 150_000,
            'payment_method_code' => 'sslcommerz',
            'placed_at' => now(),
            'shipping_address_snapshot' => [
                'name' => 'Buyer',
                'phone' => '01711112222',
                'line1' => '1 Test Rd',
                'district' => 'Dhaka',
                'division' => 'Dhaka',
            ],
        ]);

        $scorer = app(OrderFraudRiskScorer::class);
        $a = $scorer->score($order);
        $b = $scorer->score($order);

        $this->assertSame($a, $b);
        $this->assertSame(0, $a['score']);
        $this->assertSame('low', $a['band']);
        $this->assertSame('ai-fraud-1.0', $a['ruleset_version']);
        $this->assertSame([], $a['reasons']);
        $this->assertArrayHasKey('identity_hash', $a['signal_snapshot']);
        Http::assertNothingSent();
    }

    public function test_failed_payments_and_velocity_raise_score_with_reason_codes(): void
    {
        $user = User::factory()->create(['created_at' => now()->subDays(10)]);
        $prior = Order::factory()->create([
            'user_id' => $user->id,
            'total_amount_minor' => 100_000,
            'placed_at' => now()->subMinutes(5),
            'payment_method_code' => 'sslcommerz',
        ]);
        PaymentAttempt::query()->create([
            'attempt_ref' => 'ATT-FAIL-1',
            'idempotency_key' => 'idem-fail-1',
            'order_id' => $prior->id,
            'provider' => 'sslcommerz',
            'method_code' => 'sslcommerz',
            'status' => 'failed',
            'currency_code' => 'BDT',
            'amount_minor' => 100_000,
            'attempted_at' => now()->subMinutes(4),
        ]);
        Order::factory()->create([
            'user_id' => $user->id,
            'total_amount_minor' => 100_000,
            'placed_at' => now()->subMinutes(3),
            'payment_method_code' => 'sslcommerz',
        ]);
        Order::factory()->create([
            'user_id' => $user->id,
            'total_amount_minor' => 100_000,
            'placed_at' => now()->subMinutes(2),
            'payment_method_code' => 'sslcommerz',
        ]);

        $order = Order::factory()->create([
            'user_id' => $user->id,
            'total_amount_minor' => 100_000,
            'placed_at' => now(),
            'payment_method_code' => 'sslcommerz',
            'shipping_address_snapshot' => [
                'name' => 'Buyer',
                'phone' => '01799998888',
                'line1' => '2 Test Rd',
                'district' => 'Dhaka',
                'division' => 'Dhaka',
            ],
        ]);

        $result = app(OrderFraudRiskScorer::class)->score($order);
        $codes = array_column($result['reasons'], 'code');

        $this->assertContains('failed_payments_24h', $codes);
        $this->assertContains('duplicate_checkout_15m', $codes);
        $this->assertContains('order_velocity_1h', $codes);
        // 15 + 20 + 25 = 60 → high band
        $this->assertSame(60, $result['score']);
        $this->assertSame('high', $result['band']);
    }

    public function test_identity_isolation_guest_vs_user(): void
    {
        $userA = User::factory()->create();
        $userB = User::factory()->create();

        Order::factory()->count(4)->create([
            'user_id' => $userA->id,
            'placed_at' => now()->subMinutes(2),
            'total_amount_minor' => 50_000,
        ]);

        $orderB = Order::factory()->create([
            'user_id' => $userB->id,
            'placed_at' => now(),
            'total_amount_minor' => 50_000,
            'payment_method_code' => 'sslcommerz',
            'shipping_address_snapshot' => [
                'name' => 'Other',
                'phone' => '01800001111',
                'line1' => '9 Isolation',
                'district' => 'Dhaka',
                'division' => 'Dhaka',
            ],
        ]);

        $result = app(OrderFraudRiskScorer::class)->score($orderB);
        $codes = array_column($result['reasons'], 'code');
        $this->assertNotContains('order_velocity_1h', $codes);
        $this->assertNotContains('duplicate_checkout_15m', $codes);
        $this->assertSame(0, $result['score']);
    }

    public function test_assess_is_idempotent_and_does_not_mutate_commerce(): void
    {
        Queue::fake();
        $user = User::factory()->create(['created_at' => now()->subDays(5)]);
        $order = Order::factory()->create([
            'user_id' => $user->id,
            'status' => 'placed',
            'payment_status' => 'pending',
            'total_amount_minor' => 120_000,
            'payment_method_code' => 'cod',
            'placed_at' => now(),
        ]);

        $before = [
            'status' => $order->status,
            'payment_status' => $order->payment_status,
            'total_amount_minor' => $order->total_amount_minor,
        ];

        $service = app(OrderFraudRiskService::class);
        $first = $service->assess($order);
        $second = $service->assess($order->fresh());

        $this->assertSame($first->id, $second->id);
        $this->assertSame($first->source_content_hash, $second->source_content_hash);
        $this->assertSame(1, OrderFraudAssessment::query()->count());
        $this->assertTrue($first->advisory_only);

        $fresh = $order->fresh();
        $this->assertSame($before['status'], $fresh->status);
        $this->assertSame($before['payment_status'], $fresh->payment_status);
        $this->assertSame($before['total_amount_minor'], $fresh->total_amount_minor);
        $this->assertSame('none', $service->publicPayload($first)['auto_action']);
        Http::assertNothingSent();
    }

    public function test_staff_can_view_and_review_without_auto_punitive_action(): void
    {
        Queue::fake();
        $staff = User::factory()->staff(StaffRole::Manager)->create();
        $order = Order::factory()->create([
            'total_amount_minor' => 80_000,
            'payment_method_code' => 'cod',
            'placed_at' => now(),
        ]);
        app(OrderFraudRiskService::class)->assess($order);

        $this->actingAs($staff);
        $this->getJson("/api/v1/staff/orders/{$order->order_number}/fraud-risk")
            ->assertOk()
            ->assertJsonPath('data.assessment.available', true)
            ->assertJsonPath('data.assessment.auto_action', 'none')
            ->assertJsonPath('data.assessment.accuracy_status', 'UNVERIFIED');

        $this->patchJson("/api/v1/staff/orders/{$order->order_number}/fraud-risk/review", [
            'review_status' => 'cleared',
            'review_note' => 'False positive — verified phone',
            'score' => 99,
        ])->assertStatus(422);

        $this->patchJson("/api/v1/staff/orders/{$order->order_number}/fraud-risk/review", [
            'review_status' => 'cleared',
            'review_note' => 'False positive — verified phone',
        ])
            ->assertOk()
            ->assertJsonPath('data.assessment.review_status', 'cleared')
            ->assertJsonPath('data.auto_action', 'none');

        $fresh = $order->fresh();
        $this->assertSame('placed', $fresh->status->value ?? $fresh->status);
        $this->assertSame('pending', $fresh->payment_status->value ?? $fresh->payment_status);
        Http::assertNothingSent();
    }

    public function test_customer_cannot_access_fraud_risk_endpoints(): void
    {
        Queue::fake();
        $customer = User::factory()->create();
        $order = Order::factory()->create(['user_id' => $customer->id]);

        $this->actingAs($customer);
        $this->getJson("/api/v1/staff/orders/{$order->order_number}/fraud-risk")
            ->assertForbidden();
        $this->postJson("/api/v1/staff/orders/{$order->order_number}/fraud-risk/reassess")
            ->assertForbidden();
    }

    public function test_order_created_dispatches_assessment_job_when_enabled(): void
    {
        Queue::fake();
        $order = Order::factory()->create();

        Queue::assertPushed(AssessOrderFraudRisk::class, function (AssessOrderFraudRisk $job) use ($order) {
            return $job->orderId === $order->id;
        });
    }

    public function test_missing_signals_are_safe_and_bands_are_documented(): void
    {
        $order = Order::factory()->create([
            'user_id' => null,
            'guest_email' => null,
            'total_amount_minor' => 10_000,
            'payment_method_code' => 'cod',
            'shipping_address_snapshot' => ['name' => 'Anon', 'line1' => 'Nowhere'],
            'placed_at' => now(),
        ]);

        $result = app(OrderFraudRiskScorer::class)->score($order);
        $this->assertContains('missing_shipping_phone', array_column($result['reasons'], 'code'));
        $this->assertSame(5, $result['score']);
        $this->assertSame('low', $result['band']);
        $this->assertSame('low', app(OrderFraudRiskScorer::class)->band(0));
        $this->assertSame('medium', app(OrderFraudRiskScorer::class)->band(30));
        $this->assertSame('high', app(OrderFraudRiskScorer::class)->band(60));
    }

    public function test_retention_prune_deletes_expired_rows_only(): void
    {
        Queue::fake();
        $keep = Order::factory()->create();
        $drop = Order::factory()->create();
        $service = app(OrderFraudRiskService::class);
        $keepRow = $service->assess($keep);
        $dropRow = $service->assess($drop);
        $dropRow->forceFill(['assessed_at' => now()->subDays(200)])->save();

        $deleted = $service->pruneExpiredAssessments(180);
        $this->assertSame(1, $deleted);
        $this->assertDatabaseHas('order_fraud_assessments', ['id' => $keepRow->id]);
        $this->assertDatabaseMissing('order_fraud_assessments', ['id' => $dropRow->id]);
    }
}
