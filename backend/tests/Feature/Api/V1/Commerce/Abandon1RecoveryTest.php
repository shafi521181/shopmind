<?php

namespace Tests\Feature\Api\V1\Commerce;

use App\Enums\CartStatus;
use App\Enums\StaffRole;
use App\Jobs\SendAbandonedCartRecoveryJob;
use App\Models\Cart;
use App\Models\CartItem;
use App\Models\CartRecoverySend;
use App\Models\CartRecoveryToken;
use App\Models\CheckoutSession;
use App\Models\ConsentRecord;
use App\Models\CustomerNotificationLog;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\Role;
use App\Models\User;
use App\Services\Commerce\AbandonedCart\AbandonedCartRecoveryService;
use App\Services\Commerce\AbandonedCart\EmailConsentLookup;
use App\Support\Money;
use Database\Seeders\RbacSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Str;
use Tests\TestCase;

class Abandon1RecoveryTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config([
            'shopmind.abandoned_cart.enabled' => true,
            'shopmind.abandoned_cart.idle_hours' => 24,
            'shopmind.abandoned_cart.max_attempts' => 2,
            'shopmind.abandoned_cart.min_hours_between_attempts' => 48,
            'shopmind.abandoned_cart.token_ttl_hours' => 72,
            'shopmind.abandoned_cart.transport' => 'mock',
            'shopmind.abandoned_cart.live_sends_authorized' => false,
            'mail.default' => 'array',
        ]);
        Http::fake();
        Mail::fake();
    }

    private function admin(): User
    {
        $this->seed(RbacSeeder::class);
        $admin = User::factory()->staff(StaffRole::Admin)->create();
        $role = Role::query()->where('slug', 'admin')->first();
        if ($role) {
            $admin->roles()->sync([$role->id]);
        }

        return $admin;
    }

    /**
     * @return array{cart: Cart, user: User, variant: ProductVariant}
     */
    private function idleCartWithConsent(bool $grantConsent = true): array
    {
        $user = User::factory()->create(['email_verified_at' => now()]);
        $product = Product::factory()->create();
        $variant = ProductVariant::factory()->create([
            'product_id' => $product->id,
            'price_amount_minor' => Money::toMinor(500),
            'is_default' => true,
        ]);
        $cart = Cart::query()->create([
            'cart_token' => (string) Str::uuid(),
            'user_id' => $user->id,
            'status' => CartStatus::Open,
            'currency_code' => 'BDT',
            'expires_at' => now()->addDays(2),
        ]);
        CartItem::query()->create([
            'cart_id' => $cart->id,
            'product_variant_id' => $variant->id,
            'quantity' => 1,
            'unit_price_amount_minor' => Money::toMinor(500),
            'currency_code' => 'BDT',
        ]);
        $cart->forceFill(['updated_at' => now()->subHours(48)])->save();

        if ($grantConsent) {
            ConsentRecord::query()->create([
                'user_id' => $user->id,
                'purpose' => 'marketing_email',
                'status' => 'granted',
                'source' => 'test',
                'captured_at' => now(),
            ]);
        }

        return ['cart' => $cart->fresh(['items', 'user']), 'user' => $user, 'variant' => $variant];
    }

    public function test_eligible_cart_queues_and_mock_sends(): void
    {
        $fixture = $this->idleCartWithConsent(true);
        $service = app(AbandonedCartRecoveryService::class);

        $result = $service->queue($fixture['cart'], true);
        $this->assertTrue($result['queued']);
        $this->assertSame('sent', $result['cart']->fresh()->recovery_status);

        $send = CartRecoverySend::query()->where('cart_id', $fixture['cart']->id)->first();
        $this->assertNotNull($send);
        $this->assertSame('sent', $send->status);
        $this->assertSame('mock', $send->transport);

        $this->assertDatabaseHas('customer_notification_logs', [
            'template_key' => 'abandoned_cart_recovery',
            'subject_id' => $fixture['cart']->id,
            'status' => 'sent',
        ]);

        Mail::assertNothingSent();
        Http::assertNothingSent();
    }

    public function test_no_consent_blocks_send(): void
    {
        $fixture = $this->idleCartWithConsent(false);
        $admin = $this->admin();
        $this->actingAs($admin);

        $this->postJson("/api/v1/staff/rewards/abandoned-carts/{$fixture['cart']->id}/recovery")
            ->assertStatus(422);

        $this->assertSame(0, CartRecoverySend::query()->count());
        Mail::assertNothingSent();
    }

    public function test_converted_cart_never_receives_later_recovery(): void
    {
        $fixture = $this->idleCartWithConsent(true);
        $service = app(AbandonedCartRecoveryService::class);
        $service->queue($fixture['cart'], true);

        $cart = $fixture['cart']->fresh();
        $cart->status = CartStatus::Converted;
        $cart->save();
        $service->suppressOnConversion($cart);

        config(['shopmind.abandoned_cart.min_hours_between_attempts' => 0]);
        $cart->forceFill([
            'updated_at' => now()->subHours(48),
            'last_recovery_sent_at' => now()->subDays(3),
            'recovery_attempts' => 0,
            'recovery_status' => 'none',
        ])->save();

        // Even if fields are tampered, status Converted denies eligibility.
        $result = $service->queue($cart->fresh(), true);
        $this->assertFalse($result['queued']);
        $this->assertSame('converted', $result['reason']);
    }

    public function test_duplicate_jobs_cannot_send_duplicate_messages(): void
    {
        config(['shopmind.abandoned_cart.max_attempts' => 1]);
        Queue::fake();
        $fixture = $this->idleCartWithConsent(true);
        $service = app(AbandonedCartRecoveryService::class);

        $a = $service->queue($fixture['cart'], true);
        $this->assertTrue($a['queued']);

        // Same attempt idempotency key is reused when re-dispatching before send completes.
        $b = $service->queue($fixture['cart']->fresh(), true);
        $this->assertContains($b['reason'], ['idempotent_replay', 'max_attempts']);
        $this->assertSame(1, CartRecoverySend::query()->where('cart_id', $fixture['cart']->id)->count());

        $plain = $a['send']->getAttribute('_plain_token');
        $token = is_string($plain) ? $plain : ('x'.str_repeat('y', 47));
        $service->deliver($fixture['cart']->id, 1, $token);
        $service->deliver($fixture['cart']->id, 1, $token);

        $this->assertSame(1, CustomerNotificationLog::query()
            ->where('template_key', 'abandoned_cart_recovery')
            ->where('subject_id', $fixture['cart']->id)
            ->count());
    }

    public function test_recovery_token_is_single_purpose_and_cart_scoped(): void
    {
        Queue::fake();
        $fixture = $this->idleCartWithConsent(true);
        $other = $this->idleCartWithConsent(true);
        $service = app(AbandonedCartRecoveryService::class);

        $queued = $service->queue($fixture['cart'], false);
        $plain = $queued['send']->getAttribute('_plain_token');
        $this->assertIsString($plain);

        $tokenRow = CartRecoveryToken::query()->where('cart_id', $fixture['cart']->id)->first();
        $this->assertNotNull($tokenRow);

        $redeemed = $this->postJson('/api/v1/cart/recover', ['token' => $plain])
            ->assertOk()
            ->assertJsonPath('data.cart_id', $fixture['cart']->id);

        $this->assertSame($fixture['cart']->cart_token, $redeemed->headers->get('X-Cart-Token'));
        $this->assertNotSame($other['cart']->cart_token, $redeemed->headers->get('X-Cart-Token'));

        // Single-purpose: second redeem fails (used)
        $this->postJson('/api/v1/cart/recover', ['token' => $plain])
            ->assertStatus(410)
            ->assertJsonPath('code', 'recovery_token_used');

        // Forged token cannot open another cart
        $this->postJson('/api/v1/cart/recover', ['token' => str_repeat('a', 48)])
            ->assertStatus(404)
            ->assertJsonPath('code', 'recovery_token_invalid');
    }

    public function test_guest_requires_authorized_email_and_consent(): void
    {
        $product = Product::factory()->create();
        $variant = ProductVariant::factory()->create([
            'product_id' => $product->id,
            'price_amount_minor' => Money::toMinor(300),
            'is_default' => true,
        ]);
        $cart = Cart::query()->create([
            'cart_token' => (string) Str::uuid(),
            'user_id' => null,
            'status' => CartStatus::Open,
            'currency_code' => 'BDT',
            'expires_at' => now()->addDay(),
        ]);
        CartItem::query()->create([
            'cart_id' => $cart->id,
            'product_variant_id' => $variant->id,
            'quantity' => 1,
            'unit_price_amount_minor' => Money::toMinor(300),
            'currency_code' => 'BDT',
        ]);
        CheckoutSession::query()->create([
            'checkout_token' => (string) Str::uuid(),
            'idempotency_key' => 'guest-abandon-'.Str::random(8),
            'cart_id' => $cart->id,
            'status' => 'pending',
            'email' => 'guest.recover@example.com',
            'currency_code' => 'BDT',
        ]);
        $cart->forceFill(['updated_at' => now()->subHours(48)])->save();

        $service = app(AbandonedCartRecoveryService::class);
        $blocked = $service->queue($cart->fresh(), true);
        $this->assertFalse($blocked['queued']);
        $this->assertSame('consent_required', $blocked['reason']);

        app(EmailConsentLookup::class)->recordGuest(
            'guest.recover@example.com',
            'granted',
            'authorized_test',
        );

        $ok = $service->queue($cart->fresh(), true);
        $this->assertTrue($ok['queued']);
        $this->assertSame('sent', $ok['cart']->fresh()->recovery_status);
        Mail::assertNothingSent();
    }

    public function test_consent_withdrawal_suppresses_deliver(): void
    {
        Queue::fake();
        $fixture = $this->idleCartWithConsent(true);
        $service = app(AbandonedCartRecoveryService::class);
        $queued = $service->queue($fixture['cart'], false);
        $plain = $queued['send']->getAttribute('_plain_token');

        ConsentRecord::query()->create([
            'user_id' => $fixture['user']->id,
            'purpose' => 'marketing_email',
            'status' => 'revoked',
            'source' => 'test',
            'captured_at' => now()->addSecond(),
        ]);

        $send = $service->deliver($fixture['cart']->id, 1, is_string($plain) ? $plain : null);
        $this->assertSame('suppressed', $send->status);
        $this->assertSame('consent_required', $send->suppress_reason);
        $this->assertSame(0, CustomerNotificationLog::query()
            ->where('template_key', 'abandoned_cart_recovery')
            ->count());
    }

    public function test_admin_readiness_endpoint_exposes_mock_status_without_secrets(): void
    {
        $admin = $this->admin();
        $this->actingAs($admin);

        $res = $this->getJson('/api/v1/staff/rewards/abandoned-carts/settings')
            ->assertOk()
            ->json('data');

        $this->assertTrue($res['transport_is_mock']);
        $this->assertSame('mocked', $res['delivery_status']);
        $this->assertSame('UNVERIFIED', $res['accuracy_status']);
        $this->assertArrayNotHasKey('smtp_password', $res);
        $this->assertArrayNotHasKey('mail_password', $res);
    }

    public function test_frequency_cap_and_scheduler_command(): void
    {
        $fixture = $this->idleCartWithConsent(true);
        $service = app(AbandonedCartRecoveryService::class);
        $service->queue($fixture['cart'], true);

        $again = $service->queue($fixture['cart']->fresh(), true);
        $this->assertFalse($again['queued']);
        $this->assertContains($again['reason'], ['frequency_cap', 'idempotent_replay', 'max_attempts', 'not_idle']);

        $this->artisan('commerce:queue-abandoned-cart-recovery', ['--limit' => 10])
            ->assertSuccessful();

        Http::assertNothingSent();
        Mail::assertNothingSent();
    }

    public function test_job_unique_id_is_stable(): void
    {
        $job = new SendAbandonedCartRecoveryJob(42, 2, 'token');
        $this->assertSame('abandoned-cart-recovery-42-2', $job->uniqueId());
    }
}
