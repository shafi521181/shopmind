<?php

namespace Tests\Feature\Api\V1\Governance;

use App\Enums\StaffRole;
use App\Models\ApiCredential;
use App\Models\ApprovalPolicy;
use App\Models\ApprovalRequest;
use App\Models\AuditEvent;
use App\Models\FeatureFlag;
use App\Models\Setting;
use App\Models\StaffInvitation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class GovernancePhase27Test extends TestCase
{
    use RefreshDatabase;

    public function test_staff_directory_invite_suspend_and_masked_email_for_viewers(): void
    {
        $admin = User::factory()->staff(StaffRole::Admin)->create();
        $manager = User::factory()->staff(StaffRole::Manager)->create([
            'email' => 'manager.ops@example.com',
        ]);

        $this->actingAs($manager);
        $list = $this->getJson('/api/v1/staff/users')->assertOk()->json('data');
        $row = collect($list['data'] ?? $list)->firstWhere('id', $manager->id);
        $this->assertNotNull($row);
        $this->assertStringContainsString('*', $row['email']);

        $this->actingAs($admin);
        $invite = $this->postJson('/api/v1/staff/invitations', [
            'email' => 'new.hire@example.com',
            'name' => 'New Hire',
            'staff_role' => 'support',
        ])->assertCreated()->json('data');

        $this->assertArrayHasKey('invite_token', $invite);
        $this->assertStringContainsString('*', $invite['invitation']['email']);

        $this->postJson('/api/v1/staff/users/'.$manager->id.'/suspend', [
            'reason' => 'Offboarding',
        ])->assertOk();

        $this->assertTrue($manager->fresh()->isSuspended());
        $this->assertDatabaseHas('audit_events', ['action' => 'staff.suspend']);
    }

    public function test_rbac_matrix_preview_and_self_approval_blocked(): void
    {
        $admin = User::factory()->staff(StaffRole::Admin)->create();
        $this->actingAs($admin);

        $this->getJson('/api/v1/staff/rbac/matrix')->assertOk()
            ->assertJsonPath('data.default_deny', true);

        $preview = $this->postJson('/api/v1/staff/rbac/preview', [
            'staff_role' => 'support',
        ])->assertOk()->json('data');
        $this->assertContains('admin.access', $preview['permissions']);
        $this->assertNotContains('settings.manage', $preview['permissions']);

        $policy = $this->postJson('/api/v1/staff/approval-policies', [
            'name' => 'Finance dual control',
            'workflow' => 'finance.write_off',
            'mode' => 'sequential',
            'forbid_self_approval' => true,
            'requires_step_up' => true,
            'steps' => [
                ['step_order' => 1, 'approver_permission' => 'finance.approve', 'min_approvals' => 1],
            ],
        ])->assertCreated()->json('data');

        $approval = ApprovalRequest::query()->create([
            'request_ref' => 'APR-'.Str::upper(Str::random(8)),
            'workflow' => 'finance.write_off',
            'approval_policy_id' => $policy['id'],
            'subject_type' => 'receivable',
            'subject_id' => 1,
            'status' => 'pending',
            'requested_by' => $admin->id,
            'current_step' => 1,
        ]);

        $this->postJson('/api/v1/staff/approvals/'.$approval->id.'/decide', [
            'decision' => 'approved',
            'step_up_confirmed' => true,
        ])->assertStatus(422);
    }

    public function test_api_credential_secret_shown_once_and_settings_rollback(): void
    {
        $admin = User::factory()->staff(StaffRole::Admin)->create();
        $this->actingAs($admin);

        $created = $this->postJson('/api/v1/staff/api-credentials', [
            'name' => 'ERP bridge',
            'scopes' => ['orders.read'],
        ])->assertCreated()->json('data');

        $this->assertNotEmpty($created['secret']);
        $this->assertSame($created['key_prefix'], substr($created['secret'], 0, 10));

        $listed = $this->getJson('/api/v1/staff/api-credentials')->assertOk()->json('data');
        $this->assertNull($listed[0]['secret']);

        Setting::query()->create([
            'group' => 'store',
            'key' => 'timezone',
            'value' => ['tz' => 'Asia/Dhaka'],
        ]);

        $this->putJson('/api/v1/staff/settings', [
            'group' => 'store',
            'key' => 'timezone',
            'value' => ['tz' => 'UTC'],
            'note' => 'temp change',
        ])->assertOk();

        $revisionId = \App\Models\ConfigRevision::query()->latest('id')->value('id');
        $this->postJson('/api/v1/staff/config-revisions/'.$revisionId.'/rollback')->assertOk();
        $this->assertSame('Asia/Dhaka', Setting::query()->where('key', 'timezone')->value('value')['tz']);
    }

    public function test_mfa_enrollment_hides_secret_after_confirm_and_audit_is_readable(): void
    {
        $admin = User::factory()->staff(StaffRole::Admin)->create();
        $this->actingAs($admin);

        $enroll = $this->postJson('/api/v1/staff/security/mfa/enroll', [
            'label' => 'primary',
        ])->assertCreated()->json('data');

        $this->assertArrayHasKey('otpauth_secret', $enroll);
        $this->assertCount(8, $enroll['recovery_codes']);

        $this->postJson('/api/v1/staff/security/mfa/'.$enroll['factor_id'].'/confirm', [
            'code' => '123456',
        ])->assertOk();

        $status = $this->getJson('/api/v1/staff/security/mfa')->assertOk()->json('data');
        $this->assertTrue($status['enrolled']);
        $this->assertArrayNotHasKey('otpauth_secret', $status['factors'][0]);

        AuditEvent::query()->create([
            'event_id' => (string) Str::uuid(),
            'actor_user_id' => $admin->id,
            'actor_type' => 'user',
            'action' => 'staff.suspend',
            'subject_type' => 'user',
            'subject_id' => $admin->id,
            'occurred_at' => now(),
        ]);

        $this->getJson('/api/v1/staff/audit-events')->assertOk()
            ->assertJsonPath('meta.immutable', true);
    }

    public function test_support_cannot_manage_settings_or_suspend(): void
    {
        $support = User::factory()->staff(StaffRole::Support)->create();
        $peer = User::factory()->staff(StaffRole::Manager)->create();
        $this->actingAs($support);

        $this->getJson('/api/v1/staff/settings')->assertForbidden();
        $this->postJson('/api/v1/staff/users/'.$peer->id.'/suspend', [
            'reason' => 'nope',
        ])->assertForbidden();
    }
}
