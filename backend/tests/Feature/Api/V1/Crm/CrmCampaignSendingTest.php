<?php

namespace Tests\Feature\Api\V1\Crm;

use App\Enums\StaffRole;
use App\Jobs\DeliverCrmCampaignRecipientJob;
use App\Models\ConsentRecord;
use App\Models\CrmCampaign;
use App\Models\CrmCampaignRecipient;
use App\Models\CustomerSegment;
use App\Models\CustomerSegmentMember;
use App\Models\User;
use App\Services\Crm\CrmCampaignService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\URL;
use Tests\TestCase;

class CrmCampaignSendingTest extends TestCase
{
    use RefreshDatabase;

    public function test_rbac_blocks_view_and_activate_without_permissions(): void
    {
        $customer = User::factory()->create();
        $this->actingAs($customer)->getJson('/api/v1/staff/crm/campaigns')->assertForbidden();

        $viewer = User::factory()->staff(StaffRole::Support)->create();
        // Support may lack crm.manage — activate must be forbidden if permission missing.
        $campaign = CrmCampaign::query()->create([
            'name' => 'Draft',
            'subject' => 'Hi',
            'body_text' => 'Body',
            'status' => 'draft',
            'consent_purpose' => 'marketing_email',
        ]);

        $this->actingAs($viewer)
            ->postJson('/api/v1/staff/crm/campaigns/'.$campaign->id.'/activate')
            ->assertForbidden();
    }

    public function test_preview_excludes_no_consent_and_counts_eligible(): void
    {
        $staff = User::factory()->staff(StaffRole::Manager)->create();
        $withConsent = User::factory()->create(['email' => 'yes@example.com']);
        $without = User::factory()->create(['email' => 'no@example.com']);
        ConsentRecord::query()->create([
            'user_id' => $withConsent->id,
            'purpose' => 'marketing_email',
            'status' => 'granted',
            'captured_at' => now(),
        ]);

        $segment = CustomerSegment::query()->create([
            'code' => 'vip-test',
            'name' => 'VIP Test',
            'rules' => [],
            'is_dynamic' => false,
            'is_active' => true,
        ]);
        foreach ([$withConsent, $without] as $user) {
            CustomerSegmentMember::query()->create([
                'customer_segment_id' => $segment->id,
                'user_id' => $user->id,
                'added_at' => now(),
                'source' => 'manual',
            ]);
        }

        $campaign = $this->actingAs($staff)
            ->postJson('/api/v1/staff/crm/campaigns', [
                'name' => 'Spring',
                'subject' => 'Hello',
                'body_text' => 'Offers inside',
                'customer_segment_id' => $segment->id,
            ])
            ->assertCreated()
            ->json('data');

        $preview = $this->actingAs($staff)
            ->getJson('/api/v1/staff/crm/campaigns/'.$campaign['id'].'/preview')
            ->assertOk()
            ->json('data');

        $this->assertSame(1, $preview['eligible_count']);
        $this->assertSame(1, $preview['excluded_count']);
        $this->assertSame(1, $preview['exclusions']['no_consent'] ?? 0);
        $this->assertSame('mock', $preview['transport_mode']);
    }

    public function test_activate_queues_mock_delivery_idempotently_and_respects_revoked_consent(): void
    {
        Queue::fake();

        $staff = User::factory()->staff(StaffRole::Manager)->create();
        $eligible = User::factory()->create(['email' => 'send@example.com']);
        $revoked = User::factory()->create(['email' => 'later@example.com']);
        ConsentRecord::query()->create([
            'user_id' => $eligible->id,
            'purpose' => 'marketing_email',
            'status' => 'granted',
            'captured_at' => now(),
        ]);
        ConsentRecord::query()->create([
            'user_id' => $revoked->id,
            'purpose' => 'marketing_email',
            'status' => 'granted',
            'captured_at' => now()->subMinute(),
        ]);

        $segment = CustomerSegment::query()->create([
            'code' => 'send-test',
            'name' => 'Send Test',
            'rules' => [],
            'is_dynamic' => false,
            'is_active' => true,
        ]);
        foreach ([$eligible, $revoked] as $user) {
            CustomerSegmentMember::query()->create([
                'customer_segment_id' => $segment->id,
                'user_id' => $user->id,
                'added_at' => now(),
                'source' => 'manual',
            ]);
        }

        $campaignId = $this->actingAs($staff)
            ->postJson('/api/v1/staff/crm/campaigns', [
                'name' => 'Queue me',
                'subject' => 'Subject',
                'body_text' => 'Body',
                'customer_segment_id' => $segment->id,
            ])
            ->assertCreated()
            ->json('data.id');

        // Revoke after audience would have been eligible at create time.
        ConsentRecord::query()->create([
            'user_id' => $revoked->id,
            'purpose' => 'marketing_email',
            'status' => 'revoked',
            'captured_at' => now(),
            'source' => 'test',
        ]);

        $this->actingAs($staff)
            ->postJson('/api/v1/staff/crm/campaigns/'.$campaignId.'/activate')
            ->assertOk()
            ->assertJsonPath('data.status', 'sending');

        $this->assertSame(1, CrmCampaignRecipient::query()->where('status', 'queued')->count());
        $this->assertSame(1, CrmCampaignRecipient::query()->where('status', 'suppressed')->count());
        Queue::assertPushed(DeliverCrmCampaignRecipientJob::class, 1);

        $queued = CrmCampaignRecipient::query()->where('status', 'queued')->first();
        app(CrmCampaignService::class)->deliverRecipient($queued->id);

        $queued->refresh();
        $this->assertSame('sent', $queued->status);
        $this->assertSame('mock', $queued->transport_mode);
        $this->assertNotNull($queued->message_id);

        // Idempotent second deliver.
        app(CrmCampaignService::class)->deliverRecipient($queued->id);
        $this->assertSame(1, CrmCampaignRecipient::query()->where('status', 'sent')->count());

        $report = $this->actingAs($staff)
            ->getJson('/api/v1/staff/crm/campaigns/'.$campaignId.'/report')
            ->assertOk()
            ->json('data');

        $this->assertSame(1, $report['counts']['sent']);
        $this->assertSame(1, $report['counts']['suppressed']);
        $this->assertSame('unavailable', $report['metric_quality']['opens']);
        $this->assertSame('completed', CrmCampaign::query()->find($campaignId)->status);
    }

    public function test_unsubscribe_revokes_consent_and_blocks_pending_send(): void
    {
        $user = User::factory()->create(['email' => 'unsub@example.com']);
        ConsentRecord::query()->create([
            'user_id' => $user->id,
            'purpose' => 'marketing_email',
            'status' => 'granted',
            'captured_at' => now(),
        ]);

        $url = URL::temporarySignedRoute(
            'api.v1.campaigns.unsubscribe',
            now()->addHour(),
            ['user' => $user->id, 'purpose' => 'marketing_email', 'campaign' => null],
        );

        $this->getJson($url)->assertOk()->assertJsonPath('data.unsubscribed', true);

        $this->assertDatabaseHas('consent_records', [
            'user_id' => $user->id,
            'purpose' => 'marketing_email',
            'status' => 'revoked',
        ]);
        $this->assertDatabaseHas('crm_email_suppressions', [
            'user_id' => $user->id,
            'reason' => 'unsubscribed',
        ]);
    }

    public function test_schedule_rejects_past_and_blocks_early_activate(): void
    {
        $staff = User::factory()->staff(StaffRole::Manager)->create();
        $campaignId = $this->actingAs($staff)
            ->postJson('/api/v1/staff/crm/campaigns', [
                'name' => 'Later',
                'subject' => 'S',
                'body_text' => 'B',
            ])
            ->assertCreated()
            ->json('data.id');

        $this->actingAs($staff)
            ->postJson('/api/v1/staff/crm/campaigns/'.$campaignId.'/schedule', [
                'scheduled_at' => now()->subHour()->toIso8601String(),
            ])
            ->assertStatus(422);

        $this->actingAs($staff)
            ->postJson('/api/v1/staff/crm/campaigns/'.$campaignId.'/schedule', [
                'scheduled_at' => now()->addDay()->toIso8601String(),
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'scheduled');

        $this->actingAs($staff)
            ->postJson('/api/v1/staff/crm/campaigns/'.$campaignId.'/activate')
            ->assertStatus(422);
    }
}
