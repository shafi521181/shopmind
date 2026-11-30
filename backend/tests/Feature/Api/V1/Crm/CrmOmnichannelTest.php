<?php

namespace Tests\Feature\Api\V1\Crm;

use App\Enums\StaffRole;
use App\Models\AiReplySuggestion;
use App\Models\ChannelWebhookEvent;
use App\Models\ConversationAuditLog;
use App\Models\CrmAnalyticsEvent;
use App\Models\CrmConversation;
use App\Models\CrmMessage;
use App\Models\CustomerSegment;
use App\Models\KbArticle;
use App\Models\SupportTicket;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CrmOmnichannelTest extends TestCase
{
    use RefreshDatabase;

    public function test_customer_360_consent_and_lifecycle(): void
    {
        $manager = User::factory()->staff(StaffRole::Manager)->create();
        $customer = User::factory()->create();

        $this->actingAs($manager);
        $this->getJson("/api/v1/staff/crm/customers/{$customer->id}/360")
            ->assertOk()
            ->assertJsonPath('data.user.id', $customer->id)
            ->assertJsonStructure(['data' => ['profile', 'consents', 'orders', 'tickets', 'segments']]);

        $this->postJson("/api/v1/staff/crm/customers/{$customer->id}/lifecycle", [
            'lifecycle_stage' => 'active',
        ])->assertOk()->assertJsonPath('data.lifecycle_stage', 'active');

        $this->postJson("/api/v1/staff/crm/customers/{$customer->id}/consents", [
            'purpose' => 'whatsapp',
            'status' => 'granted',
            'source' => 'admin',
        ])->assertCreated();

        $this->getJson("/api/v1/staff/crm/customers/{$customer->id}/consents")
            ->assertOk()
            ->assertJsonFragment(['purpose' => 'whatsapp', 'status' => 'granted']);
    }

    public function test_segmentation_evaluates_lifecycle_rules(): void
    {
        $manager = User::factory()->staff(StaffRole::Manager)->create();
        $customer = User::factory()->create();

        $this->actingAs($manager);
        $this->postJson("/api/v1/staff/crm/customers/{$customer->id}/lifecycle", [
            'lifecycle_stage' => 'vip',
        ])->assertOk();

        $segment = $this->postJson('/api/v1/staff/crm/segments', [
            'name' => 'VIP customers',
            'code' => 'vip-customers',
            'rules' => ['lifecycle_stage' => ['vip']],
        ])->assertCreated()->json('data');

        $this->postJson("/api/v1/staff/crm/segments/{$segment['id']}/evaluate")
            ->assertOk();

        $this->assertDatabaseHas('customer_segment_members', [
            'customer_segment_id' => $segment['id'],
            'user_id' => $customer->id,
        ]);
    }

    public function test_ticket_assignment_escalation_and_human_path(): void
    {
        $support = User::factory()->staff(StaffRole::Support)->create();
        $manager = User::factory()->staff(StaffRole::Manager)->create();
        $customer = User::factory()->create();

        $this->actingAs($customer);
        $ticket = $this->postJson('/api/v1/tickets', [
            'email' => $customer->email,
            'subject' => 'Order help',
            'body' => 'Where is my order?',
            'channel' => 'web',
        ])->assertCreated()->json('data');

        $this->actingAs($support);
        $this->postJson("/api/v1/staff/tickets/{$ticket['id']}/assign", [
            'assigned_to' => $support->id,
        ])->assertOk()->assertJsonPath('data.assigned_to', $support->id);

        $this->postJson("/api/v1/staff/tickets/{$ticket['id']}/escalate", [
            'escalated_to' => $manager->id,
            'reason' => 'Needs manager',
        ])->assertOk()
            ->assertJsonPath('data.escalated_to', $manager->id)
            ->assertJsonPath('data.assigned_to', $manager->id);

        $this->assertTrue(CrmAnalyticsEvent::query()->where('event_name', 'ticket.escalated')->exists());
    }

    public function test_website_chat_ai_approval_and_handoff(): void
    {
        $agent = User::factory()->staff(StaffRole::Support)->create();
        $customer = User::factory()->create();

        $this->actingAs($agent);
        $this->postJson('/api/v1/staff/kb/articles', [
            'title' => 'Shipping times',
            'body' => 'Standard shipping takes 2-4 days in Dhaka.',
            'status' => 'published',
            'tags' => ['shipping'],
        ])->assertCreated();

        $this->actingAs($customer);
        $conversation = $this->postJson('/api/v1/conversations', [
            'channel' => 'website',
            'ai_mode' => 'approval_required',
        ])->assertCreated()
            ->assertJsonPath('data.ai_mode', 'approval_required')
            ->assertJsonPath('data.is_sandbox_channel', false)
            ->json('data.conversation');

        $send = $this->postJson("/api/v1/conversations/{$conversation['id']}/messages", [
            'body' => 'How long does shipping take?',
            'idempotency_key' => 'chat-1',
        ])->assertCreated();

        $this->assertSame('recorded', $send->json('data.delivery_status'));
        $this->assertNotNull($send->json('data.ai_suggestion'));
        $this->assertTrue($send->json('data.ai_suggestion.is_sandbox'));
        $this->assertSame('pending', $send->json('data.ai_suggestion.status'));

        // Idempotent resend
        $again = $this->postJson("/api/v1/conversations/{$conversation['id']}/messages", [
            'body' => 'How long does shipping take?',
            'idempotency_key' => 'chat-1',
        ])->assertCreated();
        $this->assertSame($send->json('data.message.message_ref'), $again->json('data.message.message_ref'));

        $suggestionId = $send->json('data.ai_suggestion.id');
        $this->actingAs($agent);
        $approved = $this->postJson("/api/v1/staff/ai-suggestions/{$suggestionId}/approve")
            ->assertOk();
        $this->assertSame('recorded', $approved->json('data.message.delivery_status'));
        $this->assertSame('approved', AiReplySuggestion::query()->find($suggestionId)->status);

        $this->postJson("/api/v1/staff/conversations/{$conversation['id']}/handoff", [
            'handoff_to' => $agent->id,
            'reason' => 'Customer asked for human',
        ])->assertOk()
            ->assertJsonPath('data.ai_mode', 'human_only');

        $this->assertTrue(ConversationAuditLog::query()
            ->where('crm_conversation_id', $conversation['id'])
            ->where('action', 'handoff')
            ->exists());
    }

    public function test_channel_webhook_idempotent_and_unavailable_live_channels(): void
    {
        $payload = [
            'event_id' => 'web-evt-1',
            'thread_id' => 'thread-abc',
            'body' => 'Hello from widget',
            'direction' => 'inbound',
        ];
        $raw = json_encode($payload);
        $secret = config('shopmind.crm.channels.website.webhook_secret');
        $signature = hash_hmac('sha256', $raw, $secret);

        $first = $this->call(
            'POST',
            '/api/v1/webhooks/channels/website',
            [],
            [],
            [],
            [
                'CONTENT_TYPE' => 'application/json',
                'HTTP_X_WEBSITE_SIGNATURE' => $signature,
                'HTTP_ACCEPT' => 'application/json',
            ],
            $raw,
        );
        $first->assertOk()->assertJsonPath('data.processing_status', 'processed');

        $second = $this->call(
            'POST',
            '/api/v1/webhooks/channels/website',
            [],
            [],
            [],
            [
                'CONTENT_TYPE' => 'application/json',
                'HTTP_X_WEBSITE_SIGNATURE' => $signature,
                'HTTP_ACCEPT' => 'application/json',
            ],
            $raw,
        );
        $second->assertOk();
        $this->assertSame(1, ChannelWebhookEvent::query()->count());
        $this->assertSame(1, CrmConversation::query()->where('external_thread_id', 'thread-abc')->count());

        $this->postJson('/api/v1/webhooks/channels/whatsapp', ['event_id' => 'x'])
            ->assertStatus(503)
            ->assertJsonPath('code', 'channel_unavailable');
    }

    public function test_outbound_whatsapp_requires_consent_and_channel_availability(): void
    {
        $agent = User::factory()->staff(StaffRole::Support)->create();
        $customer = User::factory()->create();

        $conversation = CrmConversation::query()->create([
            'conversation_ref' => 'CNV-TESTWHATSAPP',
            'user_id' => $customer->id,
            'channel' => 'whatsapp',
            'status' => 'open',
            'ai_mode' => 'human_only',
            'is_sandbox_channel' => true,
        ]);

        $this->actingAs($agent);
        $this->postJson("/api/v1/conversations/{$conversation->id}/messages", [
            'body' => 'Hello on WhatsApp',
            'direction' => 'outbound',
        ])->assertStatus(403)->assertJsonPath('code', 'consent_required');

        $this->actingAs(User::factory()->staff(StaffRole::Manager)->create());
        $this->postJson("/api/v1/staff/crm/customers/{$customer->id}/consents", [
            'purpose' => 'whatsapp',
            'status' => 'granted',
        ])->assertCreated();

        $this->actingAs($agent);
        $this->postJson("/api/v1/conversations/{$conversation->id}/messages", [
            'body' => 'Hello on WhatsApp',
            'direction' => 'outbound',
        ])->assertStatus(503)->assertJsonPath('code', 'channel_unavailable');
    }

    public function test_kb_public_search_and_never_marks_website_as_delivered(): void
    {
        $agent = User::factory()->staff(StaffRole::Support)->create();
        $this->actingAs($agent);
        $article = $this->postJson('/api/v1/staff/kb/articles', [
            'title' => 'Return policy',
            'body' => 'Returns accepted within 7 days.',
            'status' => 'draft',
        ])->assertCreated()->json('data');

        $this->postJson("/api/v1/staff/kb/articles/{$article['id']}/publish")->assertOk();

        $this->getJson('/api/v1/kb/search?q=return')
            ->assertOk()
            ->assertJsonFragment(['title' => 'Return policy']);

        $customer = User::factory()->create();
        $this->actingAs($customer);
        $conversation = $this->postJson('/api/v1/conversations', ['channel' => 'website'])
            ->assertCreated()
            ->json('data.conversation');

        $msg = $this->postJson("/api/v1/conversations/{$conversation['id']}/messages", [
            'body' => 'hi',
        ])->assertCreated();

        $this->assertSame('recorded', $msg->json('data.delivery_status'));
        $this->assertNotSame('delivered', $msg->json('data.delivery_status'));
        $this->assertDatabaseHas('crm_messages', [
            'message_ref' => $msg->json('data.message.message_ref'),
            'delivery_status' => 'recorded',
        ]);
    }

    public function test_support_cannot_manage_segments_without_crm_manage(): void
    {
        $support = User::factory()->staff(StaffRole::Support)->create();
        $this->actingAs($support);
        $this->postJson('/api/v1/staff/crm/segments', [
            'name' => 'X',
            'rules' => ['tag' => 'x'],
        ])->assertForbidden();
    }
}
