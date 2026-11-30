<?php

namespace Tests\Feature\Api\V1\Crm;

use App\Enums\StaffRole;
use App\Exceptions\DomainException;
use App\Models\ChannelWebhookEvent;
use App\Models\ConsentRecord;
use App\Models\CrmConversation;
use App\Models\CrmMessage;
use App\Models\User;
use App\Services\Crm\AiReplyService;
use App\Services\Crm\CrmChannelReadinessService;
use App\Services\Crm\MessageService;
use App\Services\Crm\Providers\SocialHttpClient;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

/**
 * CRM-LIVE — mocked WhatsApp/Messenger/Instagram verification readiness.
 * No real social API calls; LIVE_VERIFIED remains false.
 */
class CrmLiveVerificationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config([
            'app.url' => 'http://localhost',
            'shopmind.crm.mock_transport' => true,
            'shopmind.crm.live_sends_authorized' => false,
            'shopmind.crm.live_auto_replies_authorized' => false,
            'shopmind.crm.webhook_max_age_seconds' => 600,
            'shopmind.crm.messaging_window_hours' => 24,
            'shopmind.crm.http_max_attempts' => 3,
            'shopmind.crm.http_retry_backoff_ms' => [0, 0, 0],
            'shopmind.crm.channels.whatsapp.enabled' => true,
            'shopmind.crm.channels.whatsapp.access_token' => 'WA-LIVE-TOKEN',
            'shopmind.crm.channels.whatsapp.phone_number_id' => '1001',
            'shopmind.crm.channels.whatsapp.app_secret' => 'wa-app-secret',
            'shopmind.crm.channels.whatsapp.webhook_verify_token' => 'wa-verify',
            'shopmind.crm.channels.messenger.enabled' => true,
            'shopmind.crm.channels.messenger.page_access_token' => 'MSG-LIVE-TOKEN',
            'shopmind.crm.channels.messenger.app_secret' => 'msg-app-secret',
            'shopmind.crm.channels.messenger.webhook_verify_token' => 'msg-verify',
            'shopmind.crm.channels.instagram.enabled' => true,
            'shopmind.crm.channels.instagram.access_token' => 'IG-LIVE-TOKEN',
            'shopmind.crm.channels.instagram.app_secret' => 'ig-app-secret',
            'shopmind.crm.channels.instagram.webhook_verify_token' => 'ig-verify',
        ]);
    }

    public function test_readiness_states_hide_secrets_and_keep_live_verified_false(): void
    {
        Http::fake();
        $staff = User::factory()->staff(StaffRole::Support)->create();
        $this->actingAs($staff);

        $data = $this->getJson('/api/v1/staff/crm/channels/readiness')->assertOk()->json('data');
        $this->assertFalse($data['live_verified_claim']);
        $this->assertSame('UNVERIFIED', $data['accuracy_status']);
        $this->assertNotEmpty($data['onboarding_checklist']);
        $encoded = json_encode($data);
        $this->assertStringNotContainsString('WA-LIVE-TOKEN', (string) $encoded);
        $this->assertStringNotContainsString('MSG-LIVE-TOKEN', (string) $encoded);
        $this->assertStringNotContainsString('IG-LIVE-TOKEN', (string) $encoded);

        $by = collect($data['channels'])->keyBy('code');
        $this->assertSame(CrmChannelReadinessService::STATE_CONFIGURED, $by['whatsapp']['readiness']);
        $this->assertSame(CrmChannelReadinessService::STATE_CONFIGURED, $by['messenger']['readiness']);
        $this->assertSame(CrmChannelReadinessService::STATE_CONFIGURED, $by['instagram']['readiness']);
        $this->assertFalse($by['linkedin']['available']);
        $this->assertFalse($by['tiktok']['available']);
        $this->assertSame('UNAVAILABLE', $by['linkedin']['provider_status']);

        config([
            'shopmind.crm.mock_transport' => false,
            'shopmind.crm.live_sends_authorized' => true,
            'app.url' => 'https://crm.example.com',
        ]);
        $auth = app(CrmChannelReadinessService::class)->report();
        $this->assertSame(CrmChannelReadinessService::STATE_AUTHORIZED, collect($auth['channels'])->firstWhere('code', 'whatsapp')['readiness']);
        $this->assertFalse($auth['live_verified_claim']);
        $this->assertTrue($auth['https_app_url']);
        Http::assertNothingSent();
    }

    public function test_unauthorized_live_client_stays_mock_and_timeout_classifies(): void
    {
        Http::fake();
        $this->assertTrue(app(SocialHttpClient::class)->mockTransport());
        $mock = app(SocialHttpClient::class)->postJson(
            'https://graph.facebook.com/v21.0/1001/messages',
            'WA-LIVE-TOKEN',
            ['messaging_product' => 'whatsapp', 'to' => '8801711000000', 'type' => 'text', 'text' => ['body' => 'x']],
        );
        $this->assertSame('mock', $mock['mode']);
        Http::assertNothingSent();

        config([
            'shopmind.crm.mock_transport' => false,
            'shopmind.crm.live_sends_authorized' => true,
            'shopmind.crm.http_max_attempts' => 2,
        ]);
        Http::fake(function () {
            throw new ConnectionException('timeout');
        });
        $timeout = app(SocialHttpClient::class)->postJson(
            'https://graph.facebook.com/v21.0/1001/messages',
            'WA-LIVE-TOKEN',
            ['to' => '1', 'type' => 'text', 'text' => ['body' => 'x']],
        );
        $this->assertFalse($timeout['ok']);
        $this->assertSame(2, $timeout['attempts']);
        $this->assertSame('timeout_or_connection', $timeout['body']['error']);
    }

    public function test_live_rejection_and_success_sanitize_tokens(): void
    {
        config([
            'shopmind.crm.mock_transport' => false,
            'shopmind.crm.live_sends_authorized' => true,
            'shopmind.crm.http_max_attempts' => 1,
        ]);

        Http::fake([
            'graph.facebook.com/*' => Http::sequence()
                ->push(['error' => ['message' => 'OAuthException', 'type' => 'OAuthException', 'access_token' => 'leak']], 400)
                ->push(['messages' => [['id' => 'wamid.OK']], 'access_token' => 'should-redact'], 200),
        ]);

        $client = app(SocialHttpClient::class);
        $rejected = $client->postJson('https://graph.facebook.com/v21.0/1001/messages', 'WA-LIVE-TOKEN', [
            'messaging_product' => 'whatsapp',
            'to' => '8801711000000',
            'type' => 'text',
            'text' => ['body' => 'hi'],
        ]);
        $this->assertFalse($rejected['ok']);
        $this->assertSame(1, $rejected['attempts']);
        $this->assertSame('[redacted]', data_get($rejected, 'body.error.access_token'));

        $ok = $client->postJson('https://graph.facebook.com/v21.0/1001/messages', 'WA-LIVE-TOKEN', [
            'messaging_product' => 'whatsapp',
            'to' => '8801711000000',
            'type' => 'text',
            'text' => ['body' => 'hi'],
        ]);
        $this->assertTrue($ok['ok']);
        $this->assertSame('wamid.OK', $ok['body']['messages'][0]['id']);
        $this->assertSame('[redacted]', $ok['body']['access_token'] ?? null);
    }

    public function test_webhook_replay_and_invalid_signature_safe(): void
    {
        Http::fake();
        $payload = [
            'object' => 'whatsapp_business_account',
            'entry' => [[
                'changes' => [[
                    'value' => [
                        'messages' => [[
                            'id' => 'wamid.CRM-LIVE-1',
                            'from' => '8801711222333',
                            'timestamp' => (string) time(),
                            'type' => 'text',
                            'text' => ['body' => 'CRM live hello'],
                        ]],
                    ],
                ]],
            ]],
        ];
        $raw = json_encode($payload);
        $sig = 'sha256='.hash_hmac('sha256', $raw, 'wa-app-secret');

        $this->call('POST', '/api/v1/webhooks/channels/whatsapp', [], [], [], [
            'CONTENT_TYPE' => 'application/json',
            'HTTP_X_HUB_SIGNATURE_256' => $sig,
            'HTTP_ACCEPT' => 'application/json',
        ], $raw)->assertOk();

        $this->call('POST', '/api/v1/webhooks/channels/whatsapp', [], [], [], [
            'CONTENT_TYPE' => 'application/json',
            'HTTP_X_HUB_SIGNATURE_256' => $sig,
            'HTTP_ACCEPT' => 'application/json',
        ], $raw)->assertOk();

        $this->assertSame(1, ChannelWebhookEvent::query()->count());
        $this->assertSame(1, CrmMessage::query()->where('body', 'CRM live hello')->count());

        $this->call('POST', '/api/v1/webhooks/channels/whatsapp', [], [], [], [
            'CONTENT_TYPE' => 'application/json',
            'HTTP_X_HUB_SIGNATURE_256' => 'sha256=deadbeef',
            'HTTP_ACCEPT' => 'application/json',
        ], $raw)->assertStatus(401);

        $forgedRaw = json_encode([
            'object' => 'whatsapp_business_account',
            'entry' => [[
                'changes' => [[
                    'value' => [
                        'messages' => [[
                            'id' => 'wamid.CRM-LIVE-FORGED',
                            'from' => '8801711999888',
                            'timestamp' => (string) time(),
                            'type' => 'text',
                            'text' => ['body' => 'forged'],
                        ]],
                    ],
                ]],
            ]],
        ]);
        $this->call('POST', '/api/v1/webhooks/channels/whatsapp', [], [], [], [
            'CONTENT_TYPE' => 'application/json',
            'HTTP_X_HUB_SIGNATURE_256' => 'sha256=deadbeef',
            'HTTP_ACCEPT' => 'application/json',
        ], $forgedRaw)->assertStatus(401);

        Http::assertNothingSent();
    }

    public function test_outbound_idempotency_consent_and_messaging_window(): void
    {
        Http::fake();
        $customer = User::factory()->create();
        ConsentRecord::query()->create([
            'user_id' => $customer->id,
            'purpose' => 'whatsapp',
            'status' => 'granted',
            'source' => 'test',
            'captured_at' => now(),
        ]);
        $conversation = CrmConversation::query()->create([
            'conversation_ref' => 'CNV-CRM-LIVE',
            'user_id' => $customer->id,
            'channel' => 'whatsapp',
            'external_thread_id' => '8801711222333',
            'status' => 'open',
            'ai_mode' => 'approval_required',
            'is_sandbox_channel' => true,
        ]);
        $agent = User::factory()->staff(StaffRole::Support)->create();
        $messages = app(MessageService::class);

        // Live-strict: no inbound free-form must close the window.
        config([
            'shopmind.crm.mock_transport' => false,
            'shopmind.crm.live_sends_authorized' => true,
        ]);
        try {
            $messages->send($conversation, 'too early', 'outbound', $agent, [
                'idempotency_key' => 'crm-live-early',
            ]);
            $this->fail('Expected messaging window closed');
        } catch (DomainException $e) {
            $this->assertSame('messaging_window_closed', $e->errorCode());
        }

        config([
            'shopmind.crm.mock_transport' => true,
            'shopmind.crm.live_sends_authorized' => false,
        ]);

        $stale = CrmMessage::query()->create([
            'message_ref' => 'MSG-IN-LIVE',
            'crm_conversation_id' => $conversation->id,
            'user_id' => $customer->id,
            'direction' => 'inbound',
            'author_type' => 'customer',
            'channel' => 'whatsapp',
            'body' => 'inbound',
            'delivery_status' => 'recorded',
        ]);
        CrmMessage::query()->whereKey($stale->id)->update([
            'created_at' => now()->subHours(30),
            'updated_at' => now()->subHours(30),
        ]);

        try {
            $messages->send($conversation, 'stale window', 'outbound', $agent, [
                'idempotency_key' => 'crm-live-stale',
            ]);
            $this->fail('Expected expired window');
        } catch (DomainException $e) {
            $this->assertSame('messaging_window_closed', $e->errorCode());
        }

        CrmMessage::query()->create([
            'message_ref' => 'MSG-IN-LIVE-2',
            'crm_conversation_id' => $conversation->id,
            'user_id' => $customer->id,
            'direction' => 'inbound',
            'author_type' => 'customer',
            'channel' => 'whatsapp',
            'body' => 'fresh',
            'delivery_status' => 'recorded',
        ]);

        $first = $messages->send($conversation, 'agent reply', 'outbound', $agent, [
            'idempotency_key' => 'crm-live-out-1',
        ]);
        $second = $messages->send($conversation, 'agent reply again', 'outbound', $agent, [
            'idempotency_key' => 'crm-live-out-1',
        ]);
        $this->assertSame($first->id, $second->id);
        $this->assertSame('sent', $first->delivery_status);
        $this->assertSame('mock', $first->meta['mode'] ?? null);
        $this->assertSame(1, CrmMessage::query()->where('idempotency_key', 'crm-live-out-1')->count());
        Http::assertNothingSent();
    }

    public function test_ai_modes_preserve_and_block_social_auto_send(): void
    {
        Http::fake();
        $customer = User::factory()->create();
        $conversation = CrmConversation::query()->create([
            'conversation_ref' => 'CNV-AI-LIVE',
            'user_id' => $customer->id,
            'channel' => 'messenger',
            'external_thread_id' => 'PSID-LIVE',
            'status' => 'open',
            'ai_mode' => 'automatic',
            'is_sandbox_channel' => true,
        ]);
        $inbound = CrmMessage::query()->create([
            'message_ref' => 'MSG-AI-IN',
            'crm_conversation_id' => $conversation->id,
            'user_id' => $customer->id,
            'direction' => 'inbound',
            'author_type' => 'customer',
            'channel' => 'messenger',
            'body' => 'Help please',
            'delivery_status' => 'recorded',
        ]);

        config(['shopmind.crm.ai_replies.max_confidence_auto_send' => 0.1]);
        $suggestion = app(AiReplyService::class)->suggest($conversation, $inbound);
        $this->assertNotNull($suggestion);
        $this->assertSame('pending', $suggestion->status);
        $this->assertSame(0, CrmMessage::query()->where('direction', 'outbound')->count());

        $conversation->forceFill(['ai_mode' => 'human_only'])->save();
        $this->assertNull(app(AiReplyService::class)->suggest($conversation->fresh(), $inbound));
        Http::assertNothingSent();
    }
}
