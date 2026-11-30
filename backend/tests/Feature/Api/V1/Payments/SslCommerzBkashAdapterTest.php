<?php

namespace Tests\Feature\Api\V1\Payments;

use App\Enums\StaffRole;
use App\Models\InventoryBalance;
use App\Models\Order;
use App\Models\PaymentAttempt;
use App\Models\PaymentWebhookEvent;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\User;
use App\Models\Warehouse;
use App\Support\Money;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class SslCommerzBkashAdapterTest extends TestCase
{
    use RefreshDatabase;

    /**
     * @return array{order: Order, attempt: PaymentAttempt}
     */
    private function placeOnlineOrderReadyForGateway(string $provider): array
    {
        $warehouse = Warehouse::factory()->create(['is_default' => true, 'status' => 'active']);
        $product = Product::factory()->create(['status' => 'published', 'published_at' => now()->subHour()]);
        $variant = ProductVariant::factory()->create([
            'product_id' => $product->id,
            'price_amount_minor' => Money::toMinor(1500),
            'status' => 'active',
        ]);
        InventoryBalance::factory()->create([
            'warehouse_id' => $warehouse->id,
            'product_variant_id' => $variant->id,
            'on_hand' => 20,
        ]);

        $cart = $this->postJson('/api/v1/cart/items', [
            'product_variant_id' => $variant->id,
            'quantity' => 1,
        ])->assertOk();
        $token = $cart->headers->get('X-Cart-Token');

        $session = $this->withHeader('X-Cart-Token', $token)->postJson('/api/v1/checkout/sessions', [
            'email' => 'paybuyer@example.com',
            'shipping_method_code' => 'standard',
            'payment_method_code' => $provider,
            'idempotency_key' => 'l1-'.uniqid(),
            'shipping_address' => [
                'name' => 'Pay Buyer',
                'phone' => '01700000099',
                'line1' => '12 Test Rd',
                'district' => 'Dhaka',
                'division' => 'Dhaka',
            ],
        ])->assertCreated();

        $orderNumber = $this->postJson('/api/v1/checkout/sessions/'.$session->json('data.checkout_token').'/submit')
            ->assertCreated()
            ->json('data.order_number');

        $order = Order::query()->where('order_number', $orderNumber)->firstOrFail();
        $user = User::factory()->create(['email' => 'paybuyer@example.com']);
        $order->forceFill(['user_id' => $user->id])->save();

        $attempt = PaymentAttempt::query()->where('order_id', $order->id)->first();
        if (! $attempt) {
            $attempt = PaymentAttempt::query()->create([
                'attempt_ref' => 'PAY-TEST'.strtoupper(substr(uniqid(), -8)),
                'idempotency_key' => 'init-'.$order->id.'-'.uniqid(),
                'order_id' => $order->id,
                'provider' => $provider,
                'method_code' => $provider,
                'status' => 'initiated',
                'currency_code' => 'BDT',
                'amount_minor' => $order->total_amount_minor,
                'is_sandbox' => true,
                'provider_payload' => [],
                'attempted_at' => now(),
            ]);
        }

        return compact('order', 'attempt');
    }

    public function test_sslcommerz_unavailable_without_credentials(): void
    {
        config([
            'shopmind.payments.sslcommerz.enabled' => false,
            'shopmind.payments.sslcommerz.store_id' => null,
            'shopmind.payments.sslcommerz.store_password' => null,
        ]);

        ['order' => $order] = $this->placeOnlineOrderReadyForGateway('sslcommerz');
        $user = User::query()->findOrFail($order->user_id);

        $this->actingAs($user)
            ->postJson('/api/v1/orders/'.$order->order_number.'/payments/initiate', [
                'provider' => 'sslcommerz',
            ])
            ->assertStatus(503)
            ->assertJsonPath('code', 'payment_provider_unavailable');
    }

    public function test_sslcommerz_initiate_and_valid_ipn_captures_order(): void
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
                'sessionkey' => 'SESS123',
                'GatewayPageURL' => 'https://sandbox.sslcommerz.com/gwprocess/v4/gw.php?Q=PAY&SESSIONKEY=SESS123',
            ], 200),
        ]);

        ['order' => $order] = $this->placeOnlineOrderReadyForGateway('sslcommerz');
        $user = User::query()->findOrFail($order->user_id);

        $init = $this->actingAs($user)
            ->postJson('/api/v1/orders/'.$order->order_number.'/payments/initiate', [
                'provider' => 'sslcommerz',
            ])
            ->assertCreated()
            ->json('data');

        $this->assertSame('sslcommerz', $init['provider']);
        $this->assertTrue($init['is_sandbox']);
        $this->assertStringContainsString('gw.php', (string) $init['redirect_url']);

        $attempt = PaymentAttempt::query()->where('attempt_ref', $init['attempt_ref'])->firstOrFail();
        $amountMajor = Money::toMajor((int) $attempt->amount_minor);

        Http::fake([
            '*/validator/api/validationserverAPI.php*' => Http::response([
                'status' => 'VALID',
                'tran_id' => $attempt->attempt_ref,
                'val_id' => 'VAL123',
                'amount' => $amountMajor,
                'currency_amount' => $amountMajor,
                'currency_type' => 'BDT',
                'bank_tran_id' => 'BANK123',
            ], 200),
        ]);

        $payload = $this->signedSslCommerzIpn([
            'status' => 'VALID',
            'tran_id' => $attempt->attempt_ref,
            'val_id' => 'VAL123',
            'amount' => $amountMajor,
            'currency_amount' => $amountMajor,
            'currency_type' => 'BDT',
            'currency' => 'BDT',
            'bank_tran_id' => 'BANK123',
            'card_type' => 'VISA',
            'value_a' => $attempt->attempt_ref,
        ], 'qwerty');

        $this->call(
            'POST',
            '/api/v1/webhooks/payments/sslcommerz',
            $payload,
            [],
            [],
            ['CONTENT_TYPE' => 'application/x-www-form-urlencoded', 'HTTP_ACCEPT' => 'application/json'],
            http_build_query($payload),
        )->assertOk()->assertJsonPath('data.processing_status', 'processed');

        $this->assertSame('paid', $order->fresh()->payment_status->value);
        $this->assertSame('succeeded', $attempt->fresh()->status);
        $this->assertSame(1, PaymentWebhookEvent::query()->count());

        // Replay / duplicate IPN
        $this->call(
            'POST',
            '/api/v1/webhooks/payments/sslcommerz',
            $payload,
            [],
            [],
            ['CONTENT_TYPE' => 'application/x-www-form-urlencoded', 'HTTP_ACCEPT' => 'application/json'],
            http_build_query($payload),
        )->assertOk();
        $this->assertSame(1, PaymentWebhookEvent::query()->count());
    }

    public function test_sslcommerz_invalid_verify_sign_rejected(): void
    {
        config([
            'shopmind.payments.sslcommerz.enabled' => true,
            'shopmind.payments.sslcommerz.store_id' => 'testbox',
            'shopmind.payments.sslcommerz.store_password' => 'qwerty',
        ]);

        $payload = [
            'status' => 'VALID',
            'tran_id' => 'PAY-MISSING',
            'val_id' => 'VAL',
            'amount' => '10.00',
            'currency' => 'BDT',
            'verify_key' => 'status,tran_id,val_id,amount,currency',
            'verify_sign' => 'deadbeef',
        ];

        $this->post('/api/v1/webhooks/payments/sslcommerz', $payload)
            ->assertStatus(401)
            ->assertJsonPath('code', 'invalid_webhook_signature');
    }

    public function test_sslcommerz_amount_mismatch_does_not_capture(): void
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
                'sessionkey' => 'SESS456',
                'GatewayPageURL' => 'https://sandbox.sslcommerz.com/gwprocess/v4/gw.php?Q=PAY',
            ], 200),
            '*/validator/api/validationserverAPI.php*' => Http::response([
                'status' => 'VALID',
                'currency_amount' => '1.00',
                'currency_type' => 'BDT',
                'bank_tran_id' => 'BANKBAD',
            ], 200),
        ]);

        ['order' => $order] = $this->placeOnlineOrderReadyForGateway('sslcommerz');
        $user = User::query()->findOrFail($order->user_id);
        $init = $this->actingAs($user)
            ->postJson('/api/v1/orders/'.$order->order_number.'/payments/initiate', ['provider' => 'sslcommerz'])
            ->assertCreated()
            ->json('data');
        $attempt = PaymentAttempt::query()->where('attempt_ref', $init['attempt_ref'])->firstOrFail();

        $payload = $this->signedSslCommerzIpn([
            'status' => 'VALID',
            'tran_id' => $attempt->attempt_ref,
            'val_id' => 'VALBAD',
            'amount' => '1.00',
            'currency_amount' => '1.00',
            'currency_type' => 'BDT',
            'currency' => 'BDT',
            'bank_tran_id' => 'BANKBAD',
        ], 'qwerty');

        $this->call(
            'POST',
            '/api/v1/webhooks/payments/sslcommerz',
            $payload,
            [],
            [],
            ['CONTENT_TYPE' => 'application/x-www-form-urlencoded', 'HTTP_ACCEPT' => 'application/json'],
            http_build_query($payload),
        )->assertOk();

        $this->assertNotSame('paid', $order->fresh()->payment_status->value);
        $this->assertSame('failed', $attempt->fresh()->status);
        $this->assertSame('amount_mismatch', $attempt->fresh()->provider_payload['reconciliation_error'] ?? null);
    }

    public function test_bkash_initiate_execute_and_refund_contract(): void
    {
        config([
            'shopmind.payments.bkash.enabled' => true,
            'shopmind.payments.bkash.app_key' => 'appkey',
            'shopmind.payments.bkash.app_secret' => 'appsecret',
            'shopmind.payments.bkash.username' => 'user',
            'shopmind.payments.bkash.password' => 'pass',
            'shopmind.payments.bkash.sandbox' => true,
            'shopmind.payments.bkash.webhook_secret' => null,
        ]);

        ['order' => $order] = $this->placeOnlineOrderReadyForGateway('bkash');
        $user = User::query()->findOrFail($order->user_id);

        Http::fake(function (\Illuminate\Http\Client\Request $request) {
            $url = $request->url();
            if (str_contains($url, '/tokenized/checkout/token/grant')) {
                return Http::response([
                    'id_token' => 'token-abc',
                    'expires_in' => '3600',
                    'token_type' => 'Bearer',
                    'statusCode' => '0000',
                ], 200);
            }
            if (str_contains($url, '/tokenized/checkout/create')) {
                return Http::response([
                    'paymentID' => 'TR0001TESTPAY',
                    'bkashURL' => 'https://tokenized.sandbox.bka.sh/paypage',
                    'statusCode' => '0000',
                ], 200);
            }
            if (str_contains($url, '/tokenized/checkout/execute') || str_contains($url, '/tokenized/checkout/payment/status')) {
                $invoice = PaymentAttempt::query()->where('provider_session_id', 'TR0001TESTPAY')->value('attempt_ref')
                    ?? 'UNKNOWN';
                $amount = PaymentAttempt::query()->where('provider_session_id', 'TR0001TESTPAY')->value('amount_minor');

                return Http::response([
                    'paymentID' => 'TR0001TESTPAY',
                    'trxID' => 'BFD90TEST',
                    'transactionStatus' => 'Completed',
                    'amount' => Money::toMajor((int) ($amount ?? 0)),
                    'currency' => 'BDT',
                    'merchantInvoiceNumber' => $invoice,
                    'statusCode' => '0000',
                ], 200);
            }
            if (str_contains($url, '/tokenized/checkout/payment/refund')) {
                return Http::response([
                    'originalTrxId' => 'BFD90TEST',
                    'refundTrxId' => 'BFD90RF',
                    'refundTransactionStatus' => 'Completed',
                    'refundAmount' => '10.00',
                    'currency' => 'BDT',
                ], 200);
            }

            return Http::response(['error' => 'unfaked '.$url], 500);
        });

        $init = $this->actingAs($user)
            ->postJson('/api/v1/orders/'.$order->order_number.'/payments/initiate', [
                'provider' => 'bkash',
            ])
            ->assertCreated()
            ->json('data');

        $this->assertSame('bkash', $init['provider']);
        $this->assertTrue($init['is_sandbox']);
        $this->assertSame('https://tokenized.sandbox.bka.sh/paypage', $init['redirect_url']);

        $attempt = PaymentAttempt::query()->where('attempt_ref', $init['attempt_ref'])->firstOrFail();
        $this->assertSame('TR0001TESTPAY', $attempt->provider_session_id);

        $this->postJson('/api/v1/webhooks/payments/bkash', [
            'paymentID' => 'TR0001TESTPAY',
            'status' => 'success',
        ])->assertOk()->assertJsonPath('data.processing_status', 'processed');

        $this->assertSame('paid', $order->fresh()->payment_status->value);
        $this->assertSame('succeeded', $attempt->fresh()->status);

        $admin = User::factory()->staff(StaffRole::Manager)->create();
        $detail = $this->actingAs($admin)
            ->getJson('/api/v1/staff/orders/'.$order->order_number)
            ->assertOk()
            ->json('data.payment_attempts');
        $this->assertTrue(collect($detail)->contains(fn ($row) => ($row['provider'] ?? null) === 'bkash'));
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    private function signedSslCommerzIpn(array $payload, string $storePassword): array
    {
        $keys = ['status', 'tran_id', 'val_id', 'amount', 'currency_amount', 'currency_type', 'currency', 'bank_tran_id'];
        $payload['verify_key'] = implode(',', $keys);
        $data = [];
        foreach ($keys as $key) {
            if (array_key_exists($key, $payload)) {
                $data[$key] = $payload[$key];
            }
        }
        $data['store_passwd'] = md5($storePassword);
        ksort($data);
        $hashString = rtrim(implode('/', array_map(static fn ($v) => (string) $v, $data)), '/');
        $payload['verify_sign'] = md5($hashString);

        return $payload;
    }
}
