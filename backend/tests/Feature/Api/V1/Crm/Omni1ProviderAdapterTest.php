<?php

namespace Tests\Feature\Api\V1\Crm;

use App\Enums\StaffRole;
use App\Models\ChannelWebhookEvent;
use App\Models\ConsentRecord;
use App\Models\CrmConversation;
use App\Models\CrmMessage;
use App\Models\User;
use App\Services\Crm\AiReplyService;
use App\Services\Crm\ChannelProviderManager;
use App\Services\Crm\MessageService;
use App\Services\Crm\Providers\SocialHttpClient;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class Omni1ProviderAdapterTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config([
            'shopmind.crm.mock_transport' => true,
            'shopmind.crm.live_sends_authorized' => false,
            'shopmind.crm.live_auto_replies_authorized' => false,
            'shopmind.crm.webhook_max_age_seconds' => 600,
            'shopmind.crm.channels.whatsapp.enabled' => true,
            'shopmind.crm.channels.whatsapp.access_token' => 'WA-TOKEN',
            'shopmind.crm.channels.whatsapp.phone_number_id' => '1001',
            'shopmind.crm.channels.whatsapp.app_secret' => 'wa-app-secret',
            'shopmind.crm.channels.whatsapp.webhook_verify_token' => 'wa-verify',
            'shopmind.crm.channels.messenger.enabled' => true,
            'shopmind.crm.channels.messenger.page_access_token' => 'MSG-TOKEN',
            'shopmind.crm.channels.messenger.app_secret' => 'msg-app-secret',
            'shopmind.crm.channels.messenger.webhook_verify_token' => 'msg-verify',
            'shopmind.crm.channels.instagram.enabled' => true,
            'shopmind.crm.channels.instagram.access_token' => 'IG-TOKEN',
            'shopmind.crm.channels.instagram.app_secret' => 'ig-app-secret',
            'shopmind.crm.channels.instagram.webhook_verify_token' => 'ig-verify',
        ]);
    }

    public function test_capability_matrix_marks_linkedin_tiktok_unavailable(): void
    {
        Http::fake();
        $matrix = app(ChannelProviderManager::class)->readinessMatrix();
        $byCode = collect($matrix)->keyBy('code');

        $this->assertTrue($byCode['whatsapp']['available']);
        $this->assertTrue($byCode['messenger']['available']);
        $this->assertTrue($byCode['instagram']['available']);
        $this->assertFalse($byCode['linkedin']['available']);
        $this->assertFalse($byCode['tiktok']['available']);
        $this->assertNotEmpty($byCode['linkedin']['restriction']);
        $this->assertSame('UNVERIFIED', $byCode['whatsapp']['accuracy_status']);
        Http::assertNothingSent();
    }

    public function test_whatsapp_webhook_verify_signature_normalize_and_idempotent(): void
    {
        Http::fake();
        $payload = [
            'object' => 'whatsapp_business_account',
            'entry' => [[
                'changes' => [[
                    'value' => [
                        'messages' => [[
                            'id' => 'wamid.OMNI1',
                            'from' => '8801711000000',
                            'timestamp' => (string) time(),
                            'type' => 'text',
                            'text' => ['body' => 'Hello WA'],
                        ]],
                    ],
                ]],
            ]],
        ];
        $raw = json_encode($payload);
        $sig = 'sha256='.hash_hmac('sha256', $raw, 'wa-app-secret');

        $first = $this->call(
            'POST',
            '/api/v1/webhooks/channels/whatsapp',
            [],
            [],
            [],
            [
                'CONTENT_TYPE' => 'application/json',
                'HTTP_X_HUB_SIGNATURE_256' => $sig,
                'HTTP_ACCEPT' => 'application/json',
            ],
            $raw,
        );
        $first->assertOk()->assertJsonPath('data.processing_status', 'processed');

        $second = $this->call(
            'POST',
            '/api/v1/webhooks/channels/whatsapp',
            [],
            [],
            [],
            [
                'CONTENT_TYPE' => 'application/json',
                'HTTP_X_HUB_SIGNATURE_256' => $sig,
                'HTTP_ACCEPT' => 'application/json',
            ],
            $raw,
        );
        $second->assertOk();

        $this->assertSame(1, ChannelWebhookEvent::query()->count());
        $this->assertSame(1, CrmConversation::query()->where('external_thread_id', '8801711000000')->count());
        $this->assertSame(1, CrmMessage::query()->where('body', 'Hello WA')->count());

        $bad = $this->call(
            'POST',
            '/api/v1/webhooks/channels/whatsapp',
            [],
            [],
            [],
            [
                'CONTENT_TYPE' => 'application/json',
                'HTTP_X_HUB_SIGNATURE_256' => 'sha256=deadbeef',
                'HTTP_ACCEPT' => 'application/json',
            ],
            json_encode([
                'object' => 'whatsapp_business_account',
                'entry' => [[
                    'changes' => [[
                        'value' => [
                            'messages' => [[
                                'id' => 'wamid.OTHER',
                                'from' => '8801711000001',
                                'timestamp' => (string) time(),
                                'text' => ['body' => 'Nope'],
                            ]],
                        ],
                    ]],
                ]],
            ]),
        );
        $bad->assertStatus(401);

        Http::assertNothingSent();
    }

    public function test_meta_hub_challenge_and_stale_webhook_rejected(): void
    {
        Http::fake();
        $this->get('/api/v1/webhooks/channels/whatsapp?hub.mode=subscribe&hub.verify_token=wa-verify&hub.challenge=CHALLENGE123')
            ->assertOk()
            ->assertSee('CHALLENGE123');

        $this->get('/api/v1/webhooks/channels/whatsapp?hub.mode=subscribe&hub.verify_token=wrong&hub.challenge=X')
            ->assertForbidden();

        $payload = [
            'object' => 'whatsapp_business_account',
            'entry' => [[
                'changes' => [[
                    'value' => [
                        'messages' => [[
                            'id' => 'wamid.STALE',
                            'from' => '8801711999999',
                            'timestamp' => (string) (time() - 10_000),
                            'text' => ['body' => 'stale'],
                        ]],
                    ],
                ]],
            ]],
        ];
        $raw = json_encode($payload);
        $sig = 'sha256='.hash_hmac('sha256', $raw, 'wa-app-secret');
        $this->call(
            'POST',
            '/api/v1/webhooks/channels/whatsapp',
            [],
            [],
            [],
            [
                'CONTENT_TYPE' => 'application/json',
                'HTTP_X_HUB_SIGNATURE_256' => $sig,
                'HTTP_ACCEPT' => 'application/json',
            ],
            $raw,
        )->assertStatus(401);
    }

    public function test_messenger_inbound_and_mock_outbound_mapping(): void
    {
        Http::fake();
        $payload = [
            'object' => 'page',
            'entry' => [[
                'messaging' => [[
                    'sender' => ['id' => 'PSID-1'],
                    'recipient' => ['id' => 'PAGE-1'],
                    'timestamp' => time() * 1000,
                    'message' => ['mid' => 'mid.OMNI', 'text' => 'Hi Messenger'],
                ]],
            ]],
        ];
        $raw = json_encode($payload);
        $sig = 'sha256='.hash_hmac('sha256', $raw, 'msg-app-secret');

        $this->call(
            'POST',
            '/api/v1/webhooks/channels/messenger',
            [],
            [],
            [],
            [
                'CONTENT_TYPE' => 'application/json',
                'HTTP_X_HUB_SIGNATURE_256' => $sig,
                'HTTP_ACCEPT' => 'application/json',
            ],
            $raw,
        )->assertOk();

        $customer = User::factory()->create();
        ConsentRecord::query()->create([
            'user_id' => $customer->id,
            'purpose' => 'messenger',
            'status' => 'granted',
            'source' => 'test',
            'captured_at' => now(),
        ]);

        $conversation = CrmConversation::query()->where('external_thread_id', 'PSID-1')->first();
        $this->assertNotNull($conversation);
        $conversation->forceFill(['user_id' => $customer->id])->save();

        $agent = User::factory()->staff(StaffRole::Support)->create();
        $message = app(MessageService::class)->send($conversation, 'Reply via mock', 'outbound', $agent, [
            'author_type' => 'agent',
            'idempotency_key' => 'omni-msg-out-1',
        ]);

        $this->assertSame('sent', $message->delivery_status);
        $this->assertNotNull($message->provider_message_id);
        $this->assertSame('mock', $message->meta['mode'] ?? null);
        Http::assertNothingSent();
    }

    public function test_instagram_mock_outbound_never_hits_network(): void
    {
        Http::fake();
        $customer = User::factory()->create();
        ConsentRecord::query()->create([
            'user_id' => $customer->id,
            'purpose' => 'instagram',
            'status' => 'granted',
            'source' => 'test',
            'captured_at' => now(),
        ]);
        $conversation = CrmConversation::query()->create([
            'conversation_ref' => 'CNV-IG-1',
            'user_id' => $customer->id,
            'channel' => 'instagram',
            'external_thread_id' => 'IGSID-9',
            'status' => 'open',
            'ai_mode' => 'human_only',
            'is_sandbox_channel' => true,
        ]);
        // Customer care window requires a recent inbound before free-form outbound.
        CrmMessage::query()->create([
            'message_ref' => 'MSG-IG-IN',
            'crm_conversation_id' => $conversation->id,
            'user_id' => $customer->id,
            'direction' => 'inbound',
            'author_type' => 'customer',
            'channel' => 'instagram',
            'body' => 'hi',
            'delivery_status' => 'recorded',
        ]);

        $agent = User::factory()->staff(StaffRole::Support)->create();
        $msg = app(MessageService::class)->send($conversation, 'IG hello', 'outbound', $agent, [
            'idempotency_key' => 'ig-out-1',
        ]);
        $this->assertSame('sent', $msg->delivery_status);
        $this->assertStringStartsWith('mock_', (string) $msg->provider_message_id);
        $this->assertSame('mock', $msg->meta['mode'] ?? null);
        Http::assertNothingSent();
    }

    public function test_live_social_http_client_posts_when_authorized(): void
    {
        config([
            'shopmind.crm.mock_transport' => false,
            'shopmind.crm.live_sends_authorized' => true,
            'shopmind.crm.http_max_attempts' => 1,
        ]);

        Http::fake(function (\Illuminate\Http\Client\Request $request) {
            $this->assertStringContainsString('graph.facebook.com', $request->url());
            $this->assertTrue($request->hasHeader('Authorization'));

            return Http::response(['message_id' => 'live_ig_1'], 200);
        });

        $result = app(SocialHttpClient::class)->postJson(
            'https://graph.facebook.com/v21.0/me/messages',
            'IG-TOKEN',
            ['recipient' => ['id' => 'IGSID-9'], 'message' => ['text' => 'x']],
        );

        $this->assertSame('live', $result['mode']);
        $this->assertTrue($result['ok'], json_encode($result));
        $this->assertSame('live_ig_1', $result['body']['message_id'] ?? null);
        Http::assertSentCount(1);
    }

    public function test_automatic_ai_does_not_live_send_on_social(): void
    {
        Http::fake();
        $customer = User::factory()->create();
        $conversation = CrmConversation::query()->create([
            'conversation_ref' => 'CNV-AUTO-1',
            'user_id' => $customer->id,
            'channel' => 'whatsapp',
            'external_thread_id' => '8801700111222',
            'status' => 'open',
            'ai_mode' => 'automatic',
            'is_sandbox_channel' => true,
        ]);
        $inbound = CrmMessage::query()->create([
            'message_ref' => 'MSG-IN-AUTO',
            'crm_conversation_id' => $conversation->id,
            'user_id' => $customer->id,
            'direction' => 'inbound',
            'author_type' => 'customer',
            'channel' => 'whatsapp',
            'body' => 'Need shipping help',
            'delivery_status' => 'recorded',
        ]);

        config(['shopmind.crm.ai_replies.max_confidence_auto_send' => 0.1]);
        $suggestion = app(AiReplyService::class)->suggest($conversation, $inbound);
        $this->assertNotNull($suggestion);
        $this->assertSame('pending', $suggestion->status);
        $this->assertSame(0, CrmMessage::query()->where('direction', 'outbound')->count());
        Http::assertNothingSent();
    }

    public function test_staff_readiness_hides_secrets_and_permissions(): void
    {
        Http::fake();
        $customer = User::factory()->create();
        $this->actingAs($customer)
            ->getJson('/api/v1/staff/crm/channels/readiness')
            ->assertForbidden();

        $staff = User::factory()->staff(StaffRole::Support)->create();
        $this->actingAs($staff);
        $data = $this->getJson('/api/v1/staff/crm/channels/readiness')->assertOk()->json('data');
        $encoded = json_encode($data);
        $this->assertStringNotContainsString('WA-TOKEN', (string) $encoded);
        $this->assertStringNotContainsString('MSG-TOKEN', (string) $encoded);
        $this->assertTrue($data['mock_transport']);
        $this->assertFalse($data['live_sends_authorized']);
        $this->assertSame('UNVERIFIED', $data['accuracy_status']);
    }

    public function test_disabled_channel_still_unavailable_and_mock_client_default(): void
    {
        Http::fake();
        config(['shopmind.crm.channels.whatsapp.enabled' => false]);
        $provider = app(ChannelProviderManager::class)->driver('whatsapp');
        $this->assertFalse($provider->isAvailable());

        $this->assertTrue(app(SocialHttpClient::class)->mockTransport());
        Http::assertNothingSent();
    }
}
