<?php

namespace Tests\Feature\Api\V1\Payments;

use App\Enums\StaffRole;
use App\Models\InventoryBalance;
use App\Models\Order;
use App\Models\PaymentAttempt;
use App\Models\PaymentTransaction;
use App\Models\PaymentWebhookEvent;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\User;
use App\Models\Warehouse;
use App\Services\Payments\PaymentProviderReadinessService;
use App\Services\Payments\Providers\SslCommerz\SslCommerzClient;
use App\Support\Money;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

/**
 * PAY-LIVE-1 — readiness states + mocked provider contracts.
 * No real merchant HTTP; sandbox/live acceptance remains BLOCKED.
 */
class PayLive1ReadinessTest extends TestCase
{
    use RefreshDatabase;

    /**
     * @return array{order: Order, attempt: PaymentAttempt, user: User}
     */
    private function placeOnlineOrder(string $provider): array
    {
        $warehouse = Warehouse::factory()->create(['is_default' => true, 'status' => 'active']);
        $product = Product::factory()->create(['status' => 'published', 'published_at' => now()->subHour()]);
        $variant = ProductVariant::factory()->create([
            'product_id' => $product->id,
            'price_amount_minor' => Money::toMinor(1200),
            'status' => 'active',
        ]);
        InventoryBalance::factory()->create([
            'warehouse_id' => $warehouse->id,
            'product_variant_id' => $variant->id,
            'on_hand' => 10,
        ]);

        $cart = $this->postJson('/api/v1/cart/items', [
            'product_variant_id' => $variant->id,
            'quantity' => 1,
        ])->assertOk();
        $token = $cart->headers->get('X-Cart-Token');

        $session = $this->withHeader('X-Cart-Token', $token)->postJson('/api/v1/checkout/sessions', [
            'email' => 'paylive1@example.com',
            'shipping_method_code' => 'standard',
            'payment_method_code' => $provider,
            'idempotency_key' => 'paylive-'.uniqid(),
            'shipping_address' => [
                'name' => 'Pay Live',
                'phone' => '01700000111',
                'line1' => '1 Test',
                'district' => 'Dhaka',
                'division' => 'Dhaka',
            ],
        ])->assertCreated();

        $orderNumber = $this->postJson('/api/v1/checkout/sessions/'.$session->json('data.checkout_token').'/submit')
            ->assertCreated()
            ->json('data.order_number');

        $order = Order::query()->where('order_number', $orderNumber)->firstOrFail();
        $user = User::factory()->create(['email' => 'paylive1@example.com']);
        $order->forceFill(['user_id' => $user->id])->save();

        $attempt = PaymentAttempt::query()->firstOrCreate(
            ['order_id' => $order->id],
            [
                'attempt_ref' => 'PAY-L1'.strtoupper(substr(uniqid(), -8)),
                'idempotency_key' => 'init-'.$order->id.'-'.uniqid(),
                'provider' => $provider,
                'method_code' => $provider,
                'status' => 'initiated',
                'currency_code' => 'BDT',
                'amount_minor' => $order->total_amount_minor,
                'is_sandbox' => true,
                'provider_payload' => [],
                'attempted_at' => now(),
            ]
        );

        return compact('order', 'attempt', 'user');
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    private function signedSslIpn(array $payload, string $password): array
    {
        $keys = ['status', 'tran_id', 'val_id', 'amount', 'currency_amount', 'currency_type', 'currency', 'bank_tran_id'];
        $payload['verify_key'] = implode(',', $keys);
        $data = [];
        foreach ($keys as $key) {
            if (array_key_exists($key, $payload)) {
                $data[$key] = $payload[$key];
            }
        }
        $data['store_passwd'] = md5($password);
        ksort($data);
        $hashString = rtrim(implode('/', array_map(static fn ($v) => (string) $v, $data)), '/');
        $payload['verify_sign'] = md5($hashString);

        return $payload;
    }

    public function test_readiness_report_never_claims_live_verified_and_hides_secrets(): void
    {
        config([
            'shopmind.payments.sslcommerz.store_id' => 'secret-store',
            'shopmind.payments.sslcommerz.store_password' => 'secret-pass',
            'shopmind.payments.sslcommerz.enabled' => true,
            'shopmind.payments.sslcommerz.live_calls_authorized' => false,
            'shopmind.payments.bkash.app_key' => null,
            'app.url' => 'http://localhost',
        ]);

        $admin = User::factory()->staff(StaffRole::Admin)->create();
        $this->actingAs($admin);

        $data = $this->getJson('/api/v1/staff/payments/readiness')
            ->assertOk()
            ->json('data');

        $this->assertFalse($data['live_verified_claim']);
        $this->assertSame('BDT', $data['currency_settlement']);
        $encoded = json_encode($data);
        $this->assertStringNotContainsString('secret-pass', $encoded);
        // store_id value must never leak via readiness (only env key names).
        $this->assertStringNotContainsString('"secret-store"', $encoded);

        $ssl = collect($data['providers'])->firstWhere('code', 'sslcommerz');
        $this->assertSame(PaymentProviderReadinessService::STATE_CONFIGURED, $ssl['readiness']);
        $this->assertFalse($ssl['live_verified']);
        $this->assertContains('sandbox_e2e_unverified', $ssl['blockers']);
        $this->assertContains('https_app_url_required_for_ipn', $ssl['blockers']);

        $bkash = collect($data['providers'])->firstWhere('code', 'bkash');
        $this->assertSame('UNVERIFIED', $bkash['create_mode_status']);
        $this->assertContains('bkash_create_mode_unverified', $bkash['blockers']);
    }

    public function test_sslcommerz_cancel_ipn_does_not_mark_paid(): void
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
                'sessionkey' => 'SESS-C',
                'GatewayPageURL' => 'https://sandbox.sslcommerz.com/gwprocess/v4/gw.php?Q=C',
            ], 200),
        ]);

        ['order' => $order, 'user' => $user] = $this->placeOnlineOrder('sslcommerz');
        $init = $this->actingAs($user)
            ->postJson('/api/v1/orders/'.$order->order_number.'/payments/initiate', ['provider' => 'sslcommerz'])
            ->assertCreated()
            ->json('data');
        $attempt = PaymentAttempt::query()->where('attempt_ref', $init['attempt_ref'])->firstOrFail();

        $payload = $this->signedSslIpn([
            'status' => 'CANCELLED',
            'tran_id' => $attempt->attempt_ref,
            'val_id' => 'VAL-CANCEL',
            'amount' => Money::toMajor((int) $attempt->amount_minor),
            'currency_amount' => Money::toMajor((int) $attempt->amount_minor),
            'currency_type' => 'BDT',
            'currency' => 'BDT',
            'bank_tran_id' => '',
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
        $this->assertSame('cancelled', $attempt->fresh()->status);
    }

    public function test_invalid_signature_never_calls_validate_and_cannot_mark_paid(): void
    {
        config([
            'shopmind.payments.sslcommerz.enabled' => true,
            'shopmind.payments.sslcommerz.store_id' => 'testbox',
            'shopmind.payments.sslcommerz.store_password' => 'qwerty',
        ]);

        Http::fake();

        ['order' => $order] = $this->placeOnlineOrder('sslcommerz');
        $attempt = PaymentAttempt::query()->where('order_id', $order->id)->firstOrFail();

        $payload = [
            'status' => 'VALID',
            'tran_id' => $attempt->attempt_ref,
            'val_id' => 'VAL-FAKE',
            'amount' => Money::toMajor((int) $attempt->amount_minor),
            'currency' => 'BDT',
            'verify_key' => 'status,tran_id,val_id,amount,currency',
            'verify_sign' => 'not-a-real-signature',
        ];

        $this->post('/api/v1/webhooks/payments/sslcommerz', $payload)
            ->assertStatus(401)
            ->assertJsonPath('code', 'invalid_webhook_signature');

        Http::assertNothingSent();
        $this->assertNotSame('paid', $order->fresh()->payment_status->value);
    }

    public function test_duplicate_capture_webhook_does_not_double_settle(): void
    {
        config([
            'shopmind.payments.sslcommerz.enabled' => true,
            'shopmind.payments.sslcommerz.store_id' => 'testbox',
            'shopmind.payments.sslcommerz.store_password' => 'qwerty',
            'shopmind.payments.sslcommerz.sandbox' => true,
        ]);

        ['order' => $order, 'user' => $user] = $this->placeOnlineOrder('sslcommerz');

        Http::fake([
            '*/gwprocess/v4/api.php' => Http::response([
                'status' => 'SUCCESS',
                'sessionkey' => 'SESS-D',
                'GatewayPageURL' => 'https://sandbox.sslcommerz.com/gwprocess/v4/gw.php?Q=D',
            ], 200),
            '*/validator/api/validationserverAPI.php*' => Http::response([
                'status' => 'VALID',
                'currency_amount' => Money::toMajor((int) $order->total_amount_minor),
                'currency_type' => 'BDT',
                'bank_tran_id' => 'BANK-DUP',
            ], 200),
        ]);

        $init = $this->actingAs($user)
            ->postJson('/api/v1/orders/'.$order->order_number.'/payments/initiate', ['provider' => 'sslcommerz'])
            ->assertCreated()
            ->json('data');
        $attempt = PaymentAttempt::query()->where('attempt_ref', $init['attempt_ref'])->firstOrFail();
        $amountMajor = Money::toMajor((int) $attempt->amount_minor);

        $payload = $this->signedSslIpn([
            'status' => 'VALID',
            'tran_id' => $attempt->attempt_ref,
            'val_id' => 'VAL-DUP',
            'amount' => $amountMajor,
            'currency_amount' => $amountMajor,
            'currency_type' => 'BDT',
            'currency' => 'BDT',
            'bank_tran_id' => 'BANK-DUP',
        ], 'qwerty');

        $this->call('POST', '/api/v1/webhooks/payments/sslcommerz', $payload, [], [], [
            'CONTENT_TYPE' => 'application/x-www-form-urlencoded',
            'HTTP_ACCEPT' => 'application/json',
        ], http_build_query($payload))->assertOk();

        $this->call('POST', '/api/v1/webhooks/payments/sslcommerz', $payload, [], [], [
            'CONTENT_TYPE' => 'application/x-www-form-urlencoded',
            'HTTP_ACCEPT' => 'application/json',
        ], http_build_query($payload))->assertOk();

        $this->assertSame('paid', $order->fresh()->payment_status->value);
        $this->assertSame(1, PaymentWebhookEvent::query()->where('processing_status', 'processed')->count());
        $this->assertSame(1, PaymentTransaction::query()->where('type', 'capture')->where('status', 'posted')->count());
    }

    public function test_sslcommerz_initiate_timeout_maps_to_domain_error(): void
    {
        config([
            'shopmind.payments.sslcommerz.enabled' => true,
            'shopmind.payments.sslcommerz.store_id' => 'testbox',
            'shopmind.payments.sslcommerz.store_password' => 'qwerty',
        ]);

        Http::fake(function () {
            throw new ConnectionException('Connection timed out');
        });

        $this->expectException(\App\Exceptions\DomainException::class);
        try {
            app(SslCommerzClient::class)->initiateSession([
                'store_id' => 'testbox',
                'total_amount' => '10.00',
                'currency' => 'BDT',
                'tran_id' => 'T1',
            ]);
        } catch (\App\Exceptions\DomainException $e) {
            $this->assertSame('sslcommerz_timeout', $e->errorCode());
            throw $e;
        }
    }

    public function test_bkash_rejection_callback_does_not_capture(): void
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

        Http::fake(function (\Illuminate\Http\Client\Request $request) {
            $url = $request->url();
            if (str_contains($url, '/tokenized/checkout/token/grant')) {
                return Http::response(['id_token' => 'tok', 'expires_in' => 3600], 200);
            }
            if (str_contains($url, '/tokenized/checkout/create')) {
                return Http::response([
                    'paymentID' => 'PID-FAIL',
                    'bkashURL' => 'https://tokenized.sandbox.bka.sh/pay',
                    'statusCode' => '0000',
                ], 200);
            }

            return Http::response(['statusCode' => '9999'], 500);
        });

        ['order' => $order, 'user' => $user] = $this->placeOnlineOrder('bkash');
        $init = $this->actingAs($user)
            ->postJson('/api/v1/orders/'.$order->order_number.'/payments/initiate', ['provider' => 'bkash'])
            ->assertCreated()
            ->json('data');

        $this->postJson('/api/v1/webhooks/payments/bkash', [
            'paymentID' => $init['provider_session_id'] ?? 'PID-FAIL',
            'status' => 'failure',
        ])->assertOk();

        $this->assertNotSame('paid', $order->fresh()->payment_status->value);
    }

    public function test_customer_cannot_view_payment_readiness(): void
    {
        $customer = User::factory()->create();
        $this->actingAs($customer);
        $this->getJson('/api/v1/staff/payments/readiness')->assertForbidden();
    }
}
