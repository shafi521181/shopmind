<?php

namespace Tests\Feature\Api\V1\Payments;

use App\Enums\StaffRole;
use App\Models\InventoryBalance;
use App\Models\InventoryReservation;
use App\Models\Order;
use App\Models\PaymentAttempt;
use App\Models\PaymentWebhookEvent;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\User;
use App\Models\Warehouse;
use App\Services\Payments\PaymentReconciliationService;
use App\Services\Payments\PaymentService;
use App\Support\Money;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class PaymentFailureRecoveryReconciliationTest extends TestCase
{
    use RefreshDatabase;

    public function test_duplicate_ipn_and_concurrent_capture_are_idempotent(): void
    {
        config([
            'shopmind.payments.sslcommerz.enabled' => true,
            'shopmind.payments.sslcommerz.store_id' => 'testbox',
            'shopmind.payments.sslcommerz.store_password' => 'qwerty',
            'shopmind.payments.sslcommerz.sandbox' => true,
        ]);

        Http::fake([
            '*/gwprocess/v4/api.php' => Http::response([
                'status' => 'SUCCESS',
                'sessionkey' => 'SESS-R1',
                'GatewayPageURL' => 'https://sandbox.sslcommerz.com/gwprocess/v4/gw.php?Q=PAY',
            ], 200),
            '*/validator/api/validationserverAPI.php*' => Http::response([
                'status' => 'VALID',
                'currency_amount' => null,
                'currency_type' => 'BDT',
                'bank_tran_id' => 'BANK-R1',
            ], 200),
        ]);

        ['order' => $order, 'token' => $token] = $this->placeOnlineGuest('sslcommerz');
        $init = $this->postJson("/api/v1/orders/{$order->order_number}/payments/initiate", [
            'provider' => 'sslcommerz',
            'guest_access_token' => $token,
            'idempotency_key' => 'pay-1c-dup-1',
        ])->assertCreated()->json('data');

        $attempt = PaymentAttempt::query()->where('attempt_ref', $init['attempt_ref'])->firstOrFail();
        $amountMajor = Money::toMajor((int) $attempt->amount_minor);

        Http::fake([
            '*/validator/api/validationserverAPI.php*' => Http::response([
                'status' => 'VALID',
                'tran_id' => $attempt->attempt_ref,
                'val_id' => 'VAL-R1',
                'amount' => $amountMajor,
                'currency_amount' => $amountMajor,
                'currency_type' => 'BDT',
                'bank_tran_id' => 'BANK-R1',
            ], 200),
        ]);

        $payload = $this->signedSslCommerzIpn([
            'status' => 'VALID',
            'tran_id' => $attempt->attempt_ref,
            'val_id' => 'VAL-R1',
            'amount' => $amountMajor,
            'currency_amount' => $amountMajor,
            'currency_type' => 'BDT',
            'currency' => 'BDT',
            'bank_tran_id' => 'BANK-R1',
        ], 'qwerty');

        $this->call('POST', '/api/v1/webhooks/payments/sslcommerz', $payload, [], [], [
            'CONTENT_TYPE' => 'application/x-www-form-urlencoded',
            'HTTP_ACCEPT' => 'application/json',
        ], http_build_query($payload))->assertOk();

        $this->call('POST', '/api/v1/webhooks/payments/sslcommerz', $payload, [], [], [
            'CONTENT_TYPE' => 'application/x-www-form-urlencoded',
            'HTTP_ACCEPT' => 'application/json',
        ], http_build_query($payload))->assertOk();

        $this->assertSame(1, PaymentWebhookEvent::query()->count());
        $this->assertSame('paid', $order->fresh()->payment_status->value);
        $this->assertSame(1, $attempt->fresh()->transactions()->where('type', 'capture')->count());
    }

    public function test_retry_reuses_open_attempt_and_creates_new_after_failure_without_new_order(): void
    {
        ['order' => $order, 'token' => $token] = $this->placeOnlineGuest('sslcommerz');
        $orderNumber = $order->order_number;
        $reservedBefore = InventoryReservation::query()->where('status', 'active')->sum('quantity');

        $first = $this->postJson("/api/v1/orders/{$orderNumber}/payments/initiate", [
            'provider' => 'sandbox',
            'guest_access_token' => $token,
            'idempotency_key' => 'pay-1c-open-a',
            'simulate' => 'fail',
        ])->assertCreated()->json('data');

        $reuse = $this->postJson("/api/v1/orders/{$orderNumber}/payments/initiate", [
            'provider' => 'sandbox',
            'guest_access_token' => $token,
            'idempotency_key' => 'pay-1c-open-b',
        ])->assertCreated()->json('data');

        $this->assertSame($first['attempt_ref'], $reuse['attempt_ref']);

        $this->postJson('/api/v1/payments/sandbox/'.$first['attempt_ref'].'/complete', [
            'result' => 'fail',
            'guest_access_token' => $token,
        ])->assertOk();

        $this->assertSame('failed', $order->fresh()->payment_status->value);
        $this->assertSame(1, Order::query()->where('order_number', $orderNumber)->count());

        $retry = $this->postJson("/api/v1/orders/{$orderNumber}/payments/initiate", [
            'provider' => 'sandbox',
            'guest_access_token' => $token,
            'idempotency_key' => 'pay-1c-retry',
            'simulate' => 'success',
        ])->assertCreated()->json('data');

        $this->assertNotSame($first['attempt_ref'], $retry['attempt_ref']);
        $this->assertSame('pending', $order->fresh()->payment_status->value);
        $this->assertSame(
            (int) $reservedBefore,
            (int) InventoryReservation::query()->where('status', 'active')->sum('quantity'),
        );
    }

    public function test_reconcile_unknown_via_provider_query_and_batch_command(): void
    {
        ['order' => $order, 'token' => $token] = $this->placeOnlineGuest('sslcommerz');

        $init = $this->postJson("/api/v1/orders/{$order->order_number}/payments/initiate", [
            'provider' => 'sandbox',
            'guest_access_token' => $token,
            'idempotency_key' => 'pay-1c-recon',
            'simulate' => 'pending',
        ])->assertCreated()->json('data');

        $attempt = PaymentAttempt::query()->where('attempt_ref', $init['attempt_ref'])->firstOrFail();
        $attempt->forceFill([
            'status' => 'unknown',
            'attempted_at' => now()->subMinutes(10),
            'provider_payload' => array_merge($attempt->provider_payload ?? [], ['simulate' => 'success']),
        ])->save();

        $reserved = InventoryReservation::query()->where('status', 'active')->sum('quantity');

        app(PaymentService::class)->reconcileUnknown($attempt->fresh());
        $this->assertSame('paid', $order->fresh()->payment_status->value);
        $this->assertSame(
            (int) $reserved,
            (int) InventoryReservation::query()->where('status', 'active')->sum('quantity'),
        );

        // Second unresolved attempt for batch path (pending stays unpaid).
        $init2 = $this->postJson("/api/v1/orders/{$order->order_number}/payments/initiate", [
            'provider' => 'sandbox',
            'guest_access_token' => $token,
            'idempotency_key' => 'pay-1c-batch',
            'simulate' => 'pending',
        ]);
        // Order already paid — initiate must reject.
        $init2->assertStatus(422)->assertJsonPath('code', 'payment_already_final');

        ['order' => $order2, 'token' => $token2] = $this->placeOnlineGuest('bkash');
        $pending = $this->postJson("/api/v1/orders/{$order2->order_number}/payments/initiate", [
            'provider' => 'sandbox',
            'guest_access_token' => $token2,
            'idempotency_key' => 'pay-1c-batch-2',
            'simulate' => 'pending',
        ])->assertCreated()->json('data');

        PaymentAttempt::query()->where('attempt_ref', $pending['attempt_ref'])->update([
            'attempted_at' => now()->subMinutes(10),
        ]);

        $result = app(PaymentReconciliationService::class)->reconcileDue(50, 0);
        $this->assertGreaterThanOrEqual(1, $result['synced'] + $result['skipped']);

        $this->assertSame('pending', $order2->fresh()->payment_status->value);
        $this->artisan('payments:reconcile-pending', ['--min-interval' => 0])->assertSuccessful();
    }

    public function test_sslcommerz_expired_ipn_fails_attempt_without_releasing_stock(): void
    {
        config([
            'shopmind.payments.sslcommerz.enabled' => true,
            'shopmind.payments.sslcommerz.store_id' => 'testbox',
            'shopmind.payments.sslcommerz.store_password' => 'qwerty',
            'shopmind.payments.sslcommerz.sandbox' => true,
        ]);

        Http::fake([
            '*/gwprocess/v4/api.php' => Http::response([
                'status' => 'SUCCESS',
                'sessionkey' => 'SESS-EXP',
                'GatewayPageURL' => 'https://sandbox.sslcommerz.com/gwprocess/v4/gw.php?Q=PAY',
            ], 200),
        ]);

        ['order' => $order, 'token' => $token] = $this->placeOnlineGuest('sslcommerz');
        $reserved = InventoryReservation::query()->where('status', 'active')->sum('quantity');

        $init = $this->postJson("/api/v1/orders/{$order->order_number}/payments/initiate", [
            'provider' => 'sslcommerz',
            'guest_access_token' => $token,
            'idempotency_key' => 'pay-1c-exp',
        ])->assertCreated()->json('data');

        $attempt = PaymentAttempt::query()->where('attempt_ref', $init['attempt_ref'])->firstOrFail();
        $payload = $this->signedSslCommerzIpn([
            'status' => 'EXPIRED',
            'tran_id' => $attempt->attempt_ref,
            'val_id' => '',
            'amount' => Money::toMajor((int) $attempt->amount_minor),
            'currency_amount' => Money::toMajor((int) $attempt->amount_minor),
            'currency_type' => 'BDT',
            'currency' => 'BDT',
        ], 'qwerty');

        $this->call('POST', '/api/v1/webhooks/payments/sslcommerz', $payload, [], [], [
            'CONTENT_TYPE' => 'application/x-www-form-urlencoded',
            'HTTP_ACCEPT' => 'application/json',
        ], http_build_query($payload))->assertOk();

        $this->assertSame('failed', $attempt->fresh()->status);
        $this->assertSame('failed', $order->fresh()->payment_status->value);
        $this->assertSame(
            (int) $reserved,
            (int) InventoryReservation::query()->where('status', 'active')->sum('quantity'),
        );
    }

    public function test_staff_reconcile_and_guest_ownership_guards(): void
    {
        ['order' => $order, 'token' => $token] = $this->placeOnlineGuest('sslcommerz');
        $init = $this->postJson("/api/v1/orders/{$order->order_number}/payments/initiate", [
            'provider' => 'sandbox',
            'guest_access_token' => $token,
            'idempotency_key' => 'pay-1c-staff',
            'simulate' => 'pending',
        ])->assertCreated()->json('data');

        $attempt = PaymentAttempt::query()->where('attempt_ref', $init['attempt_ref'])->firstOrFail();
        $attempt->forceFill([
            'attempted_at' => now()->subMinutes(10),
            'provider_payload' => array_merge($attempt->provider_payload ?? [], ['simulate' => 'success']),
        ])->save();

        $this->postJson("/api/v1/orders/{$order->order_number}/payments/initiate", [
            'provider' => 'sandbox',
            'guest_access_token' => 'bad',
        ])->assertStatus(401);

        $admin = User::factory()->staff(StaffRole::Manager)->create();
        $this->actingAs($admin)
            ->postJson('/api/v1/staff/payments/attempts/'.$attempt->id.'/reconcile')
            ->assertOk()
            ->assertJsonPath('data.status', 'succeeded');

        $this->assertSame('paid', $order->fresh()->payment_status->value);
    }

    /**
     * @return array{order: Order, token: string}
     */
    private function placeOnlineGuest(string $method): array
    {
        $warehouse = Warehouse::query()->where('is_default', true)->where('status', 'active')->first()
            ?? Warehouse::factory()->create(['is_default' => true, 'status' => 'active']);
        $product = Product::factory()->create(['status' => 'published', 'published_at' => now()->subHour()]);
        $variant = ProductVariant::factory()->create([
            'product_id' => $product->id,
            'price_amount_minor' => Money::toMinor(900),
            'status' => 'active',
        ]);
        InventoryBalance::factory()->create([
            'warehouse_id' => $warehouse->id,
            'product_variant_id' => $variant->id,
            'on_hand' => 25,
        ]);

        $cart = $this->postJson('/api/v1/cart/items', [
            'product_variant_id' => $variant->id,
            'quantity' => 1,
        ])->assertOk();

        $session = $this->withHeader('X-Cart-Token', $cart->headers->get('X-Cart-Token'))
            ->postJson('/api/v1/checkout/sessions', [
                'email' => 'pay1c@example.com',
                'shipping_method_code' => 'standard',
                'payment_method_code' => $method,
                'idempotency_key' => 'pay1c-'.uniqid(),
                'shipping_address' => [
                    'name' => 'Pay1C Guest',
                    'phone' => '01700000222',
                    'line1' => '22 Recovery Rd',
                    'district' => 'Dhaka',
                    'division' => 'Dhaka',
                ],
            ])->assertCreated();

        $submitted = $this->postJson(
            '/api/v1/checkout/sessions/'.$session->json('data.checkout_token').'/submit'
        )->assertCreated();

        return [
            'order' => Order::query()->where('order_number', $submitted->json('data.order_number'))->firstOrFail(),
            'token' => (string) $submitted->json('data.guest_access_token'),
        ];
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    private function signedSslCommerzIpn(array $payload, string $storePassword): array
    {
        $keys = ['status', 'tran_id', 'val_id', 'amount', 'currency_amount', 'currency_type', 'currency', 'bank_tran_id'];
        $present = [];
        foreach ($keys as $key) {
            if (array_key_exists($key, $payload)) {
                $present[] = $key;
            }
        }
        $payload['verify_key'] = implode(',', $present);
        $data = [];
        foreach ($present as $key) {
            $data[$key] = $payload[$key];
        }
        $data['store_passwd'] = md5($storePassword);
        ksort($data);
        $payload['verify_sign'] = md5(rtrim(implode('/', array_map(static fn ($v) => (string) $v, $data)), '/'));

        return $payload;
    }
}
