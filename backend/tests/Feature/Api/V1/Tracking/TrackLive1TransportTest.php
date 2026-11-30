<?php

namespace Tests\Feature\Api\V1\Tracking;

use App\Enums\StaffRole;
use App\Models\Order;
use App\Models\TrackingDeliveryLog;
use App\Models\User;
use App\Services\Tracking\TrackingDispatcher;
use App\Services\Tracking\TrackingPayloadBuilder;
use App\Services\Tracking\Transports\Ga4MeasurementProtocolClient;
use App\Services\Tracking\Transports\LiveTrackingTransport;
use App\Services\Tracking\Transports\MetaConversionsApiClient;
use App\Services\Tracking\Transports\MockTrackingTransport;
use App\Services\Tracking\Transports\TrackingTransportFactory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class TrackLive1TransportTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config([
            'shopmind.tracking.transport' => 'mock',
            'shopmind.tracking.live_calls_authorized' => false,
            'shopmind.tracking.live_verified' => false,
            'shopmind.tracking.timeout_seconds' => 2,
            'shopmind.tracking.max_attempts' => 3,
            'shopmind.tracking.retry_backoff_ms' => [1, 1, 1],
            'shopmind.tracking.ga4.measurement_id' => 'G-TESTLIVE',
            'shopmind.tracking.ga4.api_secret' => 'ga4-secret-value',
            'shopmind.tracking.ga4.endpoint' => 'https://www.google-analytics.com/mp/collect',
            'shopmind.tracking.meta.pixel_id' => '1234567890',
            'shopmind.tracking.meta.access_token' => 'EAAB-live-token',
            'shopmind.tracking.meta.graph_base_url' => 'https://graph.facebook.com',
            'shopmind.tracking.meta.graph_version' => 'v21.0',
        ]);
    }

    public function test_factory_defaults_to_mock_without_authorization(): void
    {
        Http::fake();
        $factory = app(TrackingTransportFactory::class);
        $this->assertSame('mock', $factory->mode());
        $this->assertInstanceOf(MockTrackingTransport::class, $factory->make());

        config([
            'shopmind.tracking.transport' => 'live',
            'shopmind.tracking.live_calls_authorized' => false,
        ]);
        $this->assertSame('mock_fallback_unauthorized', app(TrackingTransportFactory::class)->mode());
        $this->assertInstanceOf(MockTrackingTransport::class, app(TrackingTransportFactory::class)->make());
        Http::assertNothingSent();
    }

    public function test_ga4_live_success_and_rejects_invalid_payload(): void
    {
        Http::fake([
            'www.google-analytics.com/*' => Http::response(null, 204),
        ]);

        config([
            'shopmind.tracking.transport' => 'live',
            'shopmind.tracking.live_calls_authorized' => true,
        ]);

        $client = app(Ga4MeasurementProtocolClient::class);
        $ok = $client->send([
            'client_id' => 'server.1',
            'events' => [[
                'name' => 'purchase',
                'params' => [
                    'currency' => 'BDT',
                    'value' => 1500.0,
                    'transaction_id' => 'ORD-1',
                    'event_id' => 'evt-1',
                ],
            ]],
        ]);
        $this->assertTrue($ok['ok']);
        $this->assertSame(204, $ok['status']);

        Http::assertSent(function (Request $request) {
            $this->assertStringContainsString('measurement_id=G-TESTLIVE', $request->url());
            $this->assertStringContainsString('api_secret=', $request->url());
            $body = $request->data();
            $this->assertSame('purchase', $body['events'][0]['name']);
            $this->assertSame('BDT', $body['events'][0]['params']['currency']);

            return true;
        });

        $this->expectException(\InvalidArgumentException::class);
        $client->assertValidPayload(['client_id' => 'x', 'events' => [['name' => 'purchase', 'params' => []]]]);
    }

    public function test_meta_live_rejects_oauth_errors_without_retry(): void
    {
        config([
            'shopmind.tracking.transport' => 'live',
            'shopmind.tracking.live_calls_authorized' => true,
            'shopmind.tracking.max_attempts' => 3,
        ]);

        Http::fake([
            'graph.facebook.com/*' => Http::response(['error' => ['type' => 'OAuthException', 'message' => 'denied']], 400),
        ]);

        $result = app(MetaConversionsApiClient::class)->send($this->metaPurchasePayload());
        $this->assertFalse($result['ok']);
        $this->assertSame(400, $result['status']);
        $this->assertSame(1, $result['attempts']);
    }

    public function test_meta_live_retries_timeouts_then_fails(): void
    {
        config([
            'shopmind.tracking.transport' => 'live',
            'shopmind.tracking.live_calls_authorized' => true,
            'shopmind.tracking.max_attempts' => 3,
        ]);

        $calls = 0;
        Http::fake(function () use (&$calls) {
            $calls++;
            throw new ConnectionException('timeout');
        });

        $result = app(MetaConversionsApiClient::class)->send($this->metaPurchasePayload());
        $this->assertFalse($result['ok']);
        $this->assertSame(3, $result['attempts']);
        $this->assertSame(3, $calls);
        $this->assertSame('meta_timeout_or_connection', $result['response']['error']);
    }

    public function test_meta_live_success_uses_bearer_token_without_logging_secret(): void
    {
        config([
            'shopmind.tracking.transport' => 'live',
            'shopmind.tracking.live_calls_authorized' => true,
            'shopmind.tracking.max_attempts' => 1,
        ]);

        Http::fake(function (Request $request) {
            $this->assertStringContainsString('/1234567890/events', $request->url());
            $this->assertTrue($request->hasHeader('Authorization'));
            $this->assertStringStartsWith('Bearer ', $request->header('Authorization')[0] ?? '');
            $this->assertStringNotContainsString('EAAB-live-token', json_encode($request->data()) ?: '');

            return Http::response(['events_received' => 1, 'fbtrace_id' => 'TRACE123'], 200);
        });

        $result = app(MetaConversionsApiClient::class)->send($this->metaPurchasePayload());
        $this->assertTrue($result['ok'], json_encode($result));
        $this->assertSame(1, $result['response']['events_received']);
    }

    /**
     * @return array<string, mixed>
     */
    private function metaPurchasePayload(): array
    {
        return [
            'data' => [[
                'event_name' => 'Purchase',
                'event_time' => time(),
                'event_id' => 'shared-event',
                'action_source' => 'website',
                'user_data' => ['external_id' => [hash('sha256', 'order|x')]],
                'custom_data' => ['currency' => 'BDT', 'value' => 99.0],
            ]],
        ];
    }

    public function test_dispatcher_idempotency_and_consent_skip_with_shared_event_id(): void
    {
        Http::fake();
        config([
            'shopmind.tracking.transport' => 'mock',
            'shopmind.tracking.live_calls_authorized' => false,
        ]);

        $order = Order::factory()->create([
            'order_number' => 'ORD-LIVE-1',
            'currency_code' => 'BDT',
            'total_amount_minor' => 150000,
            'payment_method_code' => 'cod',
        ]);
        $builder = app(TrackingPayloadBuilder::class);
        $eventId = $builder->purchaseEventId($order);
        $commerce = $builder->commerceItemsFromOrder($order);
        $dispatcher = app(TrackingDispatcher::class);

        $ga4a = $dispatcher->dispatch('ga4', 'purchase', $eventId, $builder->ga4Purchase($order, $eventId, $commerce), $order);
        $ga4b = $dispatcher->dispatch('ga4', 'purchase', $eventId, $builder->ga4Purchase($order, $eventId, $commerce), $order);
        $this->assertSame($ga4a->id, $ga4b->id);
        $this->assertSame('sent', $ga4a->status);

        $meta = $dispatcher->dispatch(
            'meta_capi',
            'Purchase',
            $eventId,
            $builder->metaPurchase($order, $eventId, $commerce),
            $order,
        );
        $this->assertSame($eventId, $meta->event_id);
        $this->assertSame($eventId, $ga4a->event_id);

        $skipped = $dispatcher->dispatch(
            'ga4',
            'view_item',
            'evt-consent',
            ['client_id' => 'browser.ack', 'events' => [['name' => 'view_item', 'params' => ['currency' => 'BDT']]]],
            null,
            'consent_analytics_required',
        );
        $this->assertSame('skipped', $skipped->status);
        $this->assertSame('consent_analytics_required', $skipped->skip_reason);

        $this->assertSame(1, TrackingDeliveryLog::query()->where('channel', 'ga4')->where('event_name', 'purchase')->count());
        Http::assertNothingSent();
    }

    public function test_live_transport_blocked_without_auth_and_admin_states(): void
    {
        Http::fake();
        config([
            'shopmind.tracking.transport' => 'live',
            'shopmind.tracking.live_calls_authorized' => false,
        ]);

        $live = app(LiveTrackingTransport::class);
        $blocked = $live->sendGa4([
            'client_id' => 'x',
            'events' => [['name' => 'page_view', 'params' => []]],
        ]);
        $this->assertFalse($blocked['ok']);
        $this->assertSame('live_blocked', $blocked['mode']);
        Http::assertNothingSent();

        $staff = User::factory()->staff(StaffRole::Admin)->create();
        $this->actingAs($staff);
        $data = $this->getJson('/api/v1/staff/tracking/settings')->assertOk()->json('data');
        $this->assertSame('CONFIGURED', $data['readiness_state']);
        $this->assertFalse($data['live_calls_authorized']);
        $this->assertFalse($data['live_verified_claim']);
        $this->assertSame('UNVERIFIED', $data['accuracy_status']);
        $encoded = json_encode($data);
        $this->assertStringNotContainsString('ga4-secret-value', (string) $encoded);
        $this->assertStringNotContainsString('EAAB-live-token', (string) $encoded);

        config([
            'shopmind.tracking.live_calls_authorized' => true,
            'shopmind.tracking.live_verified' => false,
        ]);
        $authorized = $this->getJson('/api/v1/staff/tracking/settings')->assertOk()->json('data');
        $this->assertSame('AUTHORIZED', $authorized['readiness_state']);
        $this->assertSame('live', $authorized['effective_transport']);
        $this->assertFalse($authorized['live_verified']);
    }

    public function test_public_config_still_hides_secrets_with_accuracy_status(): void
    {
        $payload = $this->getJson('/api/v1/tracking/config')->assertOk()->json('data');
        $encoded = json_encode($payload);
        $this->assertStringNotContainsString('ga4-secret-value', (string) $encoded);
        $this->assertStringNotContainsString('EAAB-live-token', (string) $encoded);
        $this->assertSame('UNVERIFIED', $payload['accuracy_status']);
        $this->assertTrue($payload['transport_is_mock']);
    }
}
