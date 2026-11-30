<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('departments', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('slug')->unique();
            $table->string('status', 32)->default('active')->index();
            $table->timestamps();
        });

        Schema::table('teams', function (Blueprint $table) {
            $table->foreignId('department_id')->nullable()->after('status')->constrained()->nullOnDelete();
        });

        Schema::create('staff_invitations', function (Blueprint $table) {
            $table->id();
            $table->string('email');
            $table->string('name')->nullable();
            $table->string('staff_role', 32);
            $table->foreignId('team_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('department_id')->nullable()->constrained()->nullOnDelete();
            $table->string('token_hash');
            $table->string('status', 32)->default('pending')->index(); // pending|accepted|revoked|expired
            $table->foreignId('invited_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('expires_at');
            $table->timestamp('accepted_at')->nullable();
            $table->timestamps();
            $table->index(['email', 'status']);
        });

        Schema::create('staff_mfa_factors', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('type', 32)->default('totp'); // totp|recovery
            $table->string('label')->nullable();
            $table->text('secret_encrypted')->nullable();
            $table->json('recovery_codes_hashed')->nullable();
            $table->boolean('is_active')->default(false);
            $table->timestamp('confirmed_at')->nullable();
            $table->timestamp('last_used_at')->nullable();
            $table->timestamps();
            $table->unique(['user_id', 'type', 'label']);
        });

        Schema::create('staff_login_devices', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('device_key', 64)->index();
            $table->string('user_agent')->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->string('label')->nullable();
            $table->timestamp('first_seen_at');
            $table->timestamp('last_seen_at');
            $table->timestamp('revoked_at')->nullable();
            $table->timestamps();
            $table->unique(['user_id', 'device_key']);
        });

        Schema::create('security_events', function (Blueprint $table) {
            $table->id();
            $table->uuid('event_id')->unique();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('severity', 32)->default('info')->index(); // info|warn|critical
            $table->string('event_type', 64)->index();
            $table->string('summary');
            $table->json('context')->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->string('status', 32)->default('open')->index(); // open|reviewing|resolved|dismissed
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();
            $table->timestamp('occurred_at');
            $table->timestamps();
        });

        Schema::create('api_credentials', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('key_prefix', 16);
            $table->string('secret_hash');
            $table->json('scopes')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('last_used_at')->nullable();
            $table->timestamp('expires_at')->nullable();
            $table->timestamp('revoked_at')->nullable();
            $table->timestamps();
            $table->index(['key_prefix', 'revoked_at']);
        });

        Schema::create('config_revisions', function (Blueprint $table) {
            $table->id();
            $table->string('scope', 64)->index(); // settings|feature_flags|webhooks|integrations
            $table->string('subject_key')->nullable();
            $table->json('before')->nullable();
            $table->json('after')->nullable();
            $table->foreignId('actor_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('note')->nullable();
            $table->timestamp('rolled_back_at')->nullable();
            $table->timestamps();
        });

        Schema::create('data_retention_policies', function (Blueprint $table) {
            $table->id();
            $table->string('code')->unique();
            $table->string('label');
            $table->string('resource', 64);
            $table->unsignedInteger('retain_days');
            $table->boolean('is_active')->default(true);
            $table->json('rules')->nullable();
            $table->timestamps();
        });

        Schema::create('approval_policies', function (Blueprint $table) {
            $table->id();
            $table->string('code')->unique();
            $table->string('name');
            $table->string('workflow', 64)->index();
            $table->string('mode', 32)->default('sequential'); // sequential|parallel
            $table->boolean('forbid_self_approval')->default(true);
            $table->boolean('requires_step_up')->default(false);
            $table->boolean('is_active')->default(true);
            $table->json('resource_scope')->nullable();
            $table->timestamps();
        });

        Schema::create('approval_policy_steps', function (Blueprint $table) {
            $table->id();
            $table->foreignId('approval_policy_id')->constrained()->cascadeOnDelete();
            $table->unsignedSmallInteger('step_order')->default(1);
            $table->string('approver_role', 64)->nullable();
            $table->string('approver_permission', 64)->nullable();
            $table->unsignedSmallInteger('min_approvals')->default(1);
            $table->timestamps();
            $table->unique(['approval_policy_id', 'step_order']);
        });

        Schema::table('approval_requests', function (Blueprint $table) {
            $table->foreignId('approval_policy_id')->nullable()->after('workflow')->constrained()->nullOnDelete();
            $table->unsignedSmallInteger('current_step')->nullable()->after('status');
            $table->json('decisions')->nullable()->after('decided_at');
        });
    }

    public function down(): void
    {
        Schema::table('approval_requests', function (Blueprint $table) {
            $table->dropConstrainedForeignId('approval_policy_id');
            $table->dropColumn(['current_step', 'decisions']);
        });
        Schema::dropIfExists('approval_policy_steps');
        Schema::dropIfExists('approval_policies');
        Schema::dropIfExists('data_retention_policies');
        Schema::dropIfExists('config_revisions');
        Schema::dropIfExists('api_credentials');
        Schema::dropIfExists('security_events');
        Schema::dropIfExists('staff_login_devices');
        Schema::dropIfExists('staff_mfa_factors');
        Schema::dropIfExists('staff_invitations');
        Schema::table('teams', function (Blueprint $table) {
            $table->dropConstrainedForeignId('department_id');
        });
        Schema::dropIfExists('departments');
    }
};
