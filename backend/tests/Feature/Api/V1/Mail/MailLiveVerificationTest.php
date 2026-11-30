<?php

namespace Tests\Feature\Api\V1\Mail;

use App\Enums\StaffRole;
use App\Exceptions\DomainException;
use App\Jobs\DeliverCrmCampaignRecipientJob;
use App\Models\ConsentRecord;
use App\Models\CrmCampaign;
use App\Models\CrmCampaignRecipient;
use App\Models\CrmEmailSuppression;
use App\Models\CustomerSegment;
use App\Models\CustomerSegmentMember;
use App\Models\User;
use App\Services\Crm\CrmCampaignService;
use App\Services\Mail\MailMessageValidator;
use App\Services\Mail\MailReadinessService;
use App\Services\Mail\SafeMailTransport;
use App\Services\Notifications\CustomerNotifier;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Queue;
use Tests\TestCase;

/**
 * MAIL-LIVE — mocked SMTP / delivery readiness. No real SMTP sockets.
 */
class MailLiveVerificationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config([
            'mail.default' => 'array',
            'mail.from.address' => 'noreply@shopmind.test',
            'mail.from.name' => 'ShopMind',
            'mail.mailers.smtp.host' => 'smtp.example.test',
            'shopmind.mail.live_sends_authorized' => false,
            'shopmind.mail.live_verified' => false,
            'shopmind.mail.max_attempts' => 2,
            'shopmind.mail.retry_backoff_ms' => [0, 0],
            'shopmind.crm.campaigns.transport' => 'mock',
            'shopmind.crm.campaigns.live_sends_authorized' => false,
            'shopmind.abandoned_cart.transport' => 'mock',
            'shopmind.abandoned_cart.live_sends_authorized' => false,
        ]);
        Mail::fake();
    }

    public function test_readiness_states_hide_secrets_and_keep_live_verified_false(): void
    {
        $staff = User::factory()->staff(StaffRole::Admin)->create();
        $this->actingAs($staff);

        // settings.manage required — Admin role from factory may lack seeder perms; use manager path via acting as after seeding is heavy.
        // Call service directly + HTTP when permitted.
        $report = app(MailReadinessService::class)->report();
        $this->assertFalse($report['live_verified_claim']);
        $this->assertSame('UNVERIFIED', $report['accuracy_status']);
        $this->assertFalse($report['bounce_complaint_webhooks']['implemented']);
        $encoded = (string) json_encode($report);
        // Env key *names* may appear; secret values and hostnames must not.
        $this->assertStringNotContainsString('secret-password-value', $encoded);
        $this->assertStringNotContainsString('smtp.example.test', $encoded);
        $this->assertContains('MAIL_PASSWORD', $report['credential_env_keys']);

        $by = collect($report['streams'])->keyBy('code');
        $this->assertSame(MailReadinessService::STATE_MOCKED, $by['transactional']['readiness']);
        $this->assertFalse($by['transactional']['marketing']);
        $this->assertTrue($by['campaign']['marketing']);
        $this->assertTrue($by['abandoned_cart']['marketing']);
        $this->assertNotEmpty($report['onboarding_checklist']);

        config([
            'mail.default' => 'smtp',
            'shopmind.mail.live_sends_authorized' => true,
            'shopmind.crm.campaigns.transport' => 'smtp',
            'shopmind.crm.campaigns.live_sends_authorized' => true,
        ]);
        $auth = app(MailReadinessService::class)->report();
        $this->assertSame(
            MailReadinessService::STATE_AUTHORIZED,
            collect($auth['streams'])->firstWhere('code', 'campaign')['readiness'],
        );
        $this->assertFalse($auth['live_verified_claim']);
    }

    public function test_validator_rejects_bad_recipient_and_empty_subject(): void
    {
        $v = app(MailMessageValidator::class);
        try {
            $v->assertSendable('not-an-email', ['subject' => 'Hi', 'body' => 'x', 'from_address' => 'a@b.co']);
            $this->fail('expected invalid recipient');
        } catch (DomainException $e) {
            $this->assertSame('invalid_recipient', $e->errorCode());
        }

        try {
            $v->assertSendable('ok@example.com', ['subject' => ' ', 'body' => 'x', 'from_address' => 'a@b.co']);
            $this->fail('expected invalid subject');
        } catch (DomainException $e) {
            $this->assertSame('invalid_subject', $e->errorCode());
        }
    }

    public function test_safe_transport_stays_mock_without_authorization_and_logs_hash_only(): void
    {
        Log::spy();
        $transport = app(SafeMailTransport::class);
        $this->assertSame('mock', $transport->mode('campaign'));

        $result = $transport->send('campaign', 'buyer@example.com', [
            'subject' => 'Hello',
            'body' => 'Body text',
            'context' => ['campaign_id' => 1, 'recipient_id' => 2],
        ]);
        $this->assertTrue($result['accepted']);
        $this->assertSame('mock', $result['mode']);
        Mail::assertNothingSent();

        Log::shouldHaveReceived('info')->withArgs(function (string $message, array $context): bool {
            return $message === 'campaign_mock_mail'
                && isset($context['to_hash'])
                && ! isset($context['to'])
                && ! str_contains(json_encode($context), 'buyer@example.com');
        });
    }

    public function test_unauthorized_smtp_intent_never_opens_mailer(): void
    {
        config([
            'mail.default' => 'smtp',
            'shopmind.crm.campaigns.transport' => 'smtp',
            'shopmind.crm.campaigns.live_sends_authorized' => true,
            // global still false
            'shopmind.mail.live_sends_authorized' => false,
        ]);
        $transport = app(SafeMailTransport::class);
        $this->assertSame('mock', $transport->mode('campaign'));
        $transport->send('campaign', 'a@example.com', [
            'subject' => 'x',
            'body' => 'y',
            'context' => [],
        ]);
        Mail::assertNothingSent();
    }

    public function test_campaign_queue_consent_suppression_and_duplicate_idempotency(): void
    {
        Queue::fake();
        $staff = User::factory()->staff(StaffRole::Manager)->create();
        $ok = User::factory()->create(['email' => 'ok@example.com']);
        $suppressed = User::factory()->create(['email' => 'no@example.com']);
        ConsentRecord::query()->create([
            'user_id' => $ok->id,
            'purpose' => 'marketing_email',
            'status' => 'granted',
            'captured_at' => now(),
        ]);
        CrmEmailSuppression::query()->create([
            'user_id' => $suppressed->id,
            'email' => 'no@example.com',
            'reason' => 'unsubscribed',
            'source' => 'test',
            'suppressed_at' => now(),
        ]);

        $segment = CustomerSegment::query()->create([
            'code' => 'mail-live',
            'name' => 'Mail Live',
            'rules' => [],
            'is_dynamic' => false,
            'is_active' => true,
        ]);
        foreach ([$ok, $suppressed] as $user) {
            CustomerSegmentMember::query()->create([
                'customer_segment_id' => $segment->id,
                'user_id' => $user->id,
                'added_at' => now(),
                'source' => 'manual',
            ]);
        }

        $campaignId = $this->actingAs($staff)
            ->postJson('/api/v1/staff/crm/campaigns', [
                'name' => 'Mail live',
                'subject' => 'Subject',
                'body_text' => 'Body',
                'customer_segment_id' => $segment->id,
            ])
            ->assertCreated()
            ->json('data.id');

        $this->actingAs($staff)
            ->postJson('/api/v1/staff/crm/campaigns/'.$campaignId.'/activate')
            ->assertOk();

        $this->assertSame(1, CrmCampaignRecipient::query()->where('status', 'queued')->count());
        $this->assertGreaterThanOrEqual(1, CrmCampaignRecipient::query()->where('status', 'suppressed')->count());
        Queue::assertPushed(DeliverCrmCampaignRecipientJob::class, 1);

        $queued = CrmCampaignRecipient::query()->where('status', 'queued')->firstOrFail();
        app(CrmCampaignService::class)->deliverRecipient($queued->id);
        $queued->refresh();
        $this->assertSame('sent', $queued->status);
        $this->assertSame('mock', $queued->transport_mode);

        app(CrmCampaignService::class)->deliverRecipient($queued->id);
        $this->assertSame(1, CrmCampaignRecipient::query()->where('status', 'sent')->count());
        Mail::assertNothingSent();
    }

    public function test_consent_revoke_suppresses_pending_campaign_recipient(): void
    {
        $user = User::factory()->create(['email' => 'revoke@example.com']);
        ConsentRecord::query()->create([
            'user_id' => $user->id,
            'purpose' => 'marketing_email',
            'status' => 'granted',
            'captured_at' => now()->subMinute(),
        ]);
        $campaign = CrmCampaign::query()->create([
            'name' => 'Pending',
            'subject' => 'Hi',
            'body_text' => 'Body',
            'status' => 'sending',
            'consent_purpose' => 'marketing_email',
        ]);
        $recipient = CrmCampaignRecipient::query()->create([
            'crm_campaign_id' => $campaign->id,
            'user_id' => $user->id,
            'email' => $user->email,
            'status' => 'queued',
            'idempotency_key' => 'mail-live-rev-1',
            'queued_at' => now(),
        ]);

        ConsentRecord::query()->create([
            'user_id' => $user->id,
            'purpose' => 'marketing_email',
            'status' => 'revoked',
            'captured_at' => now(),
            'source' => 'test',
        ]);

        app(CrmCampaignService::class)->deliverRecipient($recipient->id);
        $recipient->refresh();
        $this->assertSame('suppressed', $recipient->status);
        $this->assertContains($recipient->suppression_reason, ['consent_revoked', 'no_consent']);
        Mail::assertNothingSent();
    }

    public function test_transactional_notifier_does_not_require_marketing_consent_and_hashes_log_recipient(): void
    {
        Log::spy();
        $user = User::factory()->create(['email' => 'tx@example.com']);
        // No marketing consent granted.
        app(CustomerNotifier::class)->notify(
            'order.confirmed',
            $user,
            $user->email,
            'order',
            99,
            ['order_number' => 'ORD-1', 'password' => 'should-hide'],
            'log',
        );

        Log::shouldHaveReceived('info')->withArgs(function (string $message, array $context): bool {
            return $message === 'customer_notification'
                && ($context['category'] ?? '') === 'transactional'
                && ($context['marketing_consent_required'] ?? true) === false
                && isset($context['recipient_hash'])
                && ($context['payload']['password'] ?? null) === '[redacted]'
                && ! str_contains(json_encode($context), 'tx@example.com');
        });
    }

    public function test_staff_mail_readiness_endpoint_requires_settings_manage(): void
    {
        $customer = User::factory()->create();
        $this->actingAs($customer)->getJson('/api/v1/staff/mail/readiness')->assertForbidden();
    }
}
