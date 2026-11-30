<?php

namespace Tests\Feature\Api\V1\Tracking;

use App\Enums\StaffRole;
use App\Models\Order;
use App\Models\TrackingDeliveryLog;
use App\Models\User;
use App\Services\Tracking\PurchaseTrackingService;
use App\Services\Tracking\TrackingPayloadBuilder;
use App\Services\Tracking\TrackingProviderReadinessService;
use App\Services\Tracking\Transports\Ga4MeasurementProtocolClient;
use App\Services\Tracking\Transports\MetaConversionsApiClient;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

/**
 * TRACK-LIVE-VERIFY — readiness + mocked GA4/Meta contract verification.
 * No real provider calls; LIVE_VERIFIED remains false.
 */
class TrackLiveVerifyTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config([
            'app.url' => 'http://localhost',
            'shopmind.tracking.transport' => 'mock',
            'shopmind.tracking.live_calls_authorized' => false,
            'shopmind.tracking.timeout_seconds' => 2,
            'shopmind.tracking.max_attempts' => 3,
            'shopmind.tracking.retry_backoff_ms' => [0, 0, 0],
            'shopmind.tracking.ga4.measurement_id' => 'G-VERIFY',
            'shopmind.tracking.ga4.api_secret' => 'ga4-verify-secret',
            'shopmind.tracking.ga4.endpoint' => 'https://www.google-analytics.com/mp/collect',
            'shopmind.tracking.meta.pixel_id' => '9988776655',
            'shopmind.tracking.meta.access_token' => 'EAAB-verify-token',
            'shopmind.tracking.meta.graph_base_url' => 'https://graph.facebook.com',
            'shopmind.tracking.meta.graph_version' => 'v21.0',
        ]);
    }

    public function test_readiness_states_and_checklist_hide_secrets(): void
    {
        $admin = User::factory()->staff(StaffRole::Admin)->create();
        $this->actingAs($admin);

        $data = $this->getJson('/api/v1/staff/tracking/settings')->assertOk()->json('data');
        $this->assertSame(TrackingProviderReadinessService::STATE_CONFIGURED, $data['readiness_state']);
        $this->assertFalse($data['live_verified_claim']);
        $this->assertFalse($data['live_verified']);
        $this->assertSame('UNVERIFIED', $data['accuracy_status']);
        $this->assertNotEmpty($data['verification']['production_verification_checklist']);
        $this->assertContains(
            'TRACKING_LIVE_CALLS_AUTHORIZED is false.',
            $data['blockers'],
        );

        $coverage = collect($data['event_coverage']);
        $this->assertSame('implemented', $coverage->firstWhere('event', 'purchase')['status']);
        $this->assertSame('not_wired', $coverage->firstWhere('event', 'add_payment_info')['status']);
        $this->assertSame('not_wired', $coverage->firstWhere('event', 'refund')['status']);

        $encoded = json_encode($data);
        $this->assertStringNotContainsString('ga4-verify-secret', (string) $encoded);
        $this->assertStringNotContainsString('EAAB-verify-token', (string) $encoded);

        $ga4 = collect($data['channels'])->firstWhere('code', 'ga4');
        $this->assertSame(TrackingProviderReadinessService::STATE_CONFIGURED, $ga4['readiness']);
    }

    public function test_live_http_blocked_without_authorization_even_with_credentials(): void
    {
        Http::fake();
        config([
            'shopmind.tracking.transport' => 'mock',
            'shopmind.tracking.live_calls_authorized' => false,
        ]);

        $ga4 = app(Ga4MeasurementProtocolClient::class)->send([
            'client_id' => 'server.1',
            'events' => [[
                'name' => 'purchase',
                'params' => ['currency' => 'BDT', 'value' => 10.0, 'transaction_id' => 'ORD-X'],
            ]],
        ]);
        $this->assertFalse($ga4['ok']);
        $this->assertSame('tracking_live_calls_not_authorized', $ga4['response']['error']);

        $meta = app(MetaConversionsApiClient::class)->send([
            'data' => [[
                'event_name' => 'Purchase',
                'event_time' => time(),
                'event_id' => 'evt',
                'action_source' => 'website',
                'user_data' => ['external_id' => [hash('sha256', 'order|x')]],
                'custom_data' => ['currency' => 'BDT', 'value' => 10.0],
            ]],
        ]);
        $this->assertFalse($meta['ok']);
        $this->assertSame('tracking_live_calls_not_authorized', $meta['response']['error']);
        Http::assertNothingSent();
    }

    public function test_ga4_rejects_non_bdt_purchase_currency(): void
    {
        config([
            'shopmind.tracking.transport' => 'live',
            'shopmind.tracking.live_calls_authorized' => true,
        ]);

        try {
            app(Ga4MeasurementProtocolClient::class)->assertValidPayload([
                'client_id' => 'server.1',
                'events' => [[
                    'name' => 'purchase',
                    'params' => ['currency' => 'USD', 'value' => 1.0, 'transaction_id' => 'ORD-1'],
                ]],
            ]);
            $this->fail('Expected BDT enforcement');
        } catch (\InvalidArgumentException $e) {
            $this->assertStringContainsString('BDT', $e->getMessage());
        }
    }

    public function test_meta_requires_hashed_external_id_and_rejects_email(): void
    {
        config([
            'shopmind.tracking.transport' => 'live',
            'shopmind.tracking.live_calls_authorized' => true,
        ]);
        $meta = app(MetaConversionsApiClient::class);

        try {
            $meta->assertValidPayload([
                'data' => [[
                    'event_name' => 'Purchase',
                    'event_time' => time(),
                    'event_id' => 'e1',
                    'action_source' => 'website',
                    'user_data' => ['email' => 'a@b.com'],
                    'custom_data' => ['currency' => 'BDT', 'value' => 1.0],
                ]],
            ]);
            $this->fail('Expected raw PII rejection');
        } catch (\InvalidArgumentException $e) {
            $this->assertStringContainsString('raw PII', $e->getMessage());
        }

        try {
            $meta->assertValidPayload([
                'data' => [[
                    'event_name' => 'Purchase',
                    'event_time' => time(),
                    'event_id' => 'e1',
                    'action_source' => 'website',
                    'user_data' => ['external_id' => ['not-a-hash']],
                    'custom_data' => ['currency' => 'BDT', 'value' => 1.0],
                ]],
            ]);
            $this->fail('Expected hash rejection');
        } catch (\InvalidArgumentException $e) {
            $this->assertStringContainsString('SHA-256', $e->getMessage());
        }
    }

    public function test_mocked_authorized_payload_contracts_and_timeout(): void
    {
        config([
            'shopmind.tracking.transport' => 'live',
            'shopmind.tracking.live_calls_authorized' => true,
            'shopmind.tracking.max_attempts' => 2,
        ]);

        $order = Order::factory()->create([
            'order_number' => 'ORD-VERIFY-1',
            'currency_code' => 'BDT',
            'total_amount_minor' => 250000,
            'payment_method_code' => 'cod',
            'placed_at' => now(),
        ]);
        $builder = app(TrackingPayloadBuilder::class);
        $eventId = $builder->purchaseEventId($order);
        $commerce = $builder->commerceItemsFromOrder($order);
        $ga4Payload = $builder->ga4Purchase($order, $eventId, $commerce);
        $metaPayload = $builder->metaPurchase($order, $eventId, $commerce);

        $this->assertSame('BDT', $ga4Payload['events'][0]['params']['currency']);
        $this->assertSame('ORD-VERIFY-1', $ga4Payload['events'][0]['params']['transaction_id']);
        $this->assertSame($eventId, $metaPayload['data'][0]['event_id']);
        $this->assertMatchesRegularExpression('/^[a-f0-9]{64}$/', $metaPayload['data'][0]['user_data']['external_id'][0]);

        Http::fake([
            'www.google-analytics.com/*' => Http::response(null, 204),
            'graph.facebook.com/*' => Http::response(['events_received' => 1, 'fbtrace_id' => 'T1'], 200),
        ]);
        $this->assertTrue(app(Ga4MeasurementProtocolClient::class)->send($ga4Payload)['ok']);
        $this->assertTrue(app(MetaConversionsApiClient::class)->send($metaPayload)['ok']);

        Http::fake(function () {
            throw new ConnectionException('timeout');
        });
        $timeout = app(MetaConversionsApiClient::class)->send($metaPayload);
        $this->assertFalse($timeout['ok']);
        $this->assertSame(2, $timeout['attempts']);
        $this->assertSame('meta_timeout_or_connection', $timeout['response']['error']);
    }

    public function test_meta_oauth_rejection_does_not_retry(): void
    {
        config([
            'shopmind.tracking.transport' => 'live',
            'shopmind.tracking.live_calls_authorized' => true,
            'shopmind.tracking.max_attempts' => 3,
        ]);
        Http::fake([
            'https://graph.facebook.com/*' => Http::response(['error' => ['type' => 'OAuthException']], 400),
        ]);

        $result = app(MetaConversionsApiClient::class)->send([
            'data' => [[
                'event_name' => 'Purchase',
                'event_time' => time(),
                'event_id' => 'evt-reject',
                'action_source' => 'website',
                'user_data' => ['external_id' => [hash('sha256', 'order|reject')]],
                'custom_data' => ['currency' => 'BDT', 'value' => 12.5],
            ]],
        ]);
        $this->assertFalse($result['ok']);
        $this->assertSame(400, $result['status']);
        $this->assertSame(1, $result['attempts']);
    }

    public function test_purchase_eligibility_consent_and_dedupe_remain_enforced(): void
    {
        Http::preventStrayRequests();
        config([
            'shopmind.tracking.transport' => 'mock',
            'shopmind.tracking.live_calls_authorized' => false,
        ]);

        $order = Order::factory()->create([
            'order_number' => 'ORD-VERIFY-COD',
            'currency_code' => 'BDT',
            'total_amount_minor' => 10000,
            'payment_method_code' => 'cod',
        ]);

        $service = app(PurchaseTrackingService::class);
        $this->assertTrue($service->isEligible($order, 'cod_confirmed'));
        $this->assertFalse($service->isEligible($order, 'payment_captured'));

        // No checkout consent snapshot → skipped, not sent.
        $logs = $service->emitIfEligible($order, 'cod_confirmed');
        $this->assertCount(2, $logs);
        $this->assertSame('skipped', $logs[0]->status);
        $this->assertSame('consent_analytics_required', $logs[0]->skip_reason);

        $again = $service->emitIfEligible($order, 'cod_confirmed');
        $this->assertSame($logs[0]->id, $again[0]->id);
        $this->assertSame(
            1,
            TrackingDeliveryLog::query()->where('order_number', 'ORD-VERIFY-COD')->where('channel', 'ga4')->count(),
        );

        $builder = app(TrackingPayloadBuilder::class);
        $this->assertSame(
            $builder->purchaseEventId($order),
            hash('sha256', 'purchase|ORD-VERIFY-COD'),
        );
    }

    public function test_authorized_readiness_still_not_live_verified(): void
    {
        config([
            'shopmind.tracking.transport' => 'live',
            'shopmind.tracking.live_calls_authorized' => true,
            'app.url' => 'https://shop.example.com',
        ]);

        $report = app(TrackingProviderReadinessService::class)->report();
        $this->assertSame(TrackingProviderReadinessService::STATE_AUTHORIZED, $report['readiness']);
        $this->assertFalse($report['live_verified_claim']);
        $this->assertTrue($report['https_app_url']);
        $this->assertContains(
            'Witnessed GA4 DebugView + Meta Test Events not completed — LIVE_VERIFIED remains false.',
            $report['blockers'],
        );
    }
}
