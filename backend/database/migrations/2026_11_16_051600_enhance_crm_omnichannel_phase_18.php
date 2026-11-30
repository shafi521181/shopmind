<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('customer_profiles', function (Blueprint $table) {
            $table->string('lifecycle_stage', 32)->default('lead')->after('preferences')->index(); // lead|active|at_risk|churned|vip
            $table->json('tags')->nullable()->after('lifecycle_stage');
            $table->timestamp('last_contacted_at')->nullable()->after('tags');
            $table->timestamp('lifecycle_changed_at')->nullable()->after('last_contacted_at');
        });

        Schema::create('customer_segments', function (Blueprint $table) {
            $table->id();
            $table->string('code')->unique();
            $table->string('name');
            $table->text('description')->nullable();
            $table->json('rules'); // declarative filter rules
            $table->boolean('is_dynamic')->default(true);
            $table->boolean('is_active')->default(true);
            $table->timestamp('last_evaluated_at')->nullable();
            $table->timestamps();
        });

        Schema::create('customer_segment_members', function (Blueprint $table) {
            $table->id();
            $table->foreignId('customer_segment_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->timestamp('added_at');
            $table->string('source', 32)->default('rules'); // rules|manual
            $table->timestamps();
            $table->unique(['customer_segment_id', 'user_id'], 'segment_member_uq');
        });

        Schema::table('support_tickets', function (Blueprint $table) {
            $table->foreignId('assigned_to')->nullable()->after('channel')->constrained('users')->nullOnDelete();
            $table->foreignId('escalated_to')->nullable()->after('assigned_to')->constrained('users')->nullOnDelete();
            $table->timestamp('escalated_at')->nullable()->after('escalated_to');
            $table->string('escalation_reason')->nullable()->after('escalated_at');
            $table->foreignId('crm_conversation_id')->nullable()->after('escalation_reason')->constrained()->nullOnDelete();
            $table->string('category', 64)->nullable()->after('crm_conversation_id');
            $table->timestamp('sla_due_at')->nullable()->after('category');
            $table->timestamp('first_responded_at')->nullable()->after('sla_due_at');
            $table->timestamp('resolved_at')->nullable()->after('first_responded_at');
            $table->timestamp('closed_at')->nullable()->after('resolved_at');
        });

        Schema::table('ticket_messages', function (Blueprint $table) {
            $table->string('delivery_status', 32)->default('recorded')->after('body'); // recorded|queued|sent|delivered|failed|unknown
            $table->string('provider_message_id')->nullable()->index()->after('delivery_status');
            $table->boolean('is_internal')->default(false)->after('provider_message_id');
            $table->json('meta')->nullable()->after('is_internal');
        });

        Schema::table('crm_conversations', function (Blueprint $table) {
            $table->string('external_thread_id')->nullable()->index()->after('channel');
            $table->string('channel_account')->nullable()->after('external_thread_id');
            $table->string('ai_mode', 32)->default('approval_required')->after('status'); // automatic|approval_required|human_only
            $table->foreignId('assigned_to')->nullable()->after('ai_mode')->constrained('users')->nullOnDelete();
            $table->foreignId('handoff_to')->nullable()->after('assigned_to')->constrained('users')->nullOnDelete();
            $table->timestamp('handoff_at')->nullable()->after('handoff_to');
            $table->string('handoff_reason')->nullable()->after('handoff_at');
            $table->timestamp('last_message_at')->nullable()->after('handoff_reason');
            $table->boolean('is_sandbox_channel')->default(true)->after('last_message_at');
            $table->json('meta')->nullable()->after('is_sandbox_channel');
        });

        Schema::create('crm_messages', function (Blueprint $table) {
            $table->id();
            $table->string('message_ref')->unique();
            $table->foreignId('crm_conversation_id')->constrained()->cascadeOnDelete();
            $table->foreignId('support_ticket_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('direction', 16); // inbound|outbound
            $table->string('author_type', 32); // customer|agent|ai|system
            $table->string('channel', 32);
            $table->text('body');
            // Never claim delivered without provider confirmation
            $table->string('delivery_status', 32)->default('queued')->index(); // queued|sent|delivered|failed|unknown|recorded
            $table->string('provider_message_id')->nullable()->index();
            $table->string('idempotency_key')->nullable()->unique();
            $table->boolean('requires_approval')->default(false);
            $table->foreignId('ai_reply_suggestion_id')->nullable();
            $table->json('meta')->nullable();
            $table->timestamp('sent_at')->nullable();
            $table->timestamp('delivered_at')->nullable();
            $table->timestamp('failed_at')->nullable();
            $table->timestamps();
            $table->index(['crm_conversation_id', 'created_at']);
        });

        Schema::create('channel_webhook_events', function (Blueprint $table) {
            $table->id();
            $table->uuid('event_uuid')->unique();
            $table->string('channel', 32)->index();
            $table->string('provider_event_id')->nullable();
            $table->string('idempotency_key')->unique();
            $table->string('signature_status', 32)->default('unverified');
            $table->string('processing_status', 32)->default('pending')->index();
            $table->json('payload');
            $table->string('related_conversation_ref')->nullable()->index();
            $table->text('error_message')->nullable();
            $table->timestamp('received_at');
            $table->timestamp('processed_at')->nullable();
            $table->timestamps();
            $table->unique(['channel', 'provider_event_id']);
        });

        Schema::create('kb_categories', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('slug')->unique();
            $table->unsignedInteger('sort_order')->default(0);
            $table->boolean('is_published')->default(true);
            $table->timestamps();
        });

        Schema::create('kb_articles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('kb_category_id')->nullable()->constrained()->nullOnDelete();
            $table->string('title');
            $table->string('slug')->unique();
            $table->string('status', 32)->default('draft')->index(); // draft|published|archived
            $table->string('excerpt')->nullable();
            $table->longText('body');
            $table->json('tags')->nullable();
            $table->foreignId('authored_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('published_at')->nullable()->index();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('ai_reply_suggestions', function (Blueprint $table) {
            $table->id();
            $table->string('suggestion_ref')->unique();
            $table->foreignId('crm_conversation_id')->constrained()->cascadeOnDelete();
            $table->foreignId('crm_message_id')->nullable()->constrained()->nullOnDelete(); // inbound trigger
            $table->text('suggested_body');
            $table->string('status', 32)->default('pending')->index(); // pending|approved|rejected|auto_sent|superseded
            $table->string('mode_at_creation', 32); // automatic|approval_required|human_only
            $table->json('sources')->nullable(); // kb article ids, etc.
            $table->decimal('confidence', 5, 4)->nullable();
            $table->boolean('is_sandbox')->default(true);
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();
            $table->string('review_note')->nullable();
            $table->timestamps();
        });

        Schema::table('crm_messages', function (Blueprint $table) {
            $table->foreign('ai_reply_suggestion_id')
                ->references('id')
                ->on('ai_reply_suggestions')
                ->nullOnDelete();
        });

        Schema::create('conversation_audit_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('crm_conversation_id')->constrained()->cascadeOnDelete();
            $table->foreignId('actor_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('action', 64); // created|assigned|escalated|handoff|ai_mode_changed|message_sent|status_changed
            $table->string('from_value')->nullable();
            $table->string('to_value')->nullable();
            $table->json('meta')->nullable();
            $table->timestamp('occurred_at');
            $table->timestamps();
            $table->index(['crm_conversation_id', 'occurred_at']);
        });

        Schema::create('crm_analytics_events', function (Blueprint $table) {
            $table->id();
            $table->string('event_name', 64)->index();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('crm_conversation_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('support_ticket_id')->nullable()->constrained()->nullOnDelete();
            $table->string('channel', 32)->nullable();
            $table->json('properties')->nullable();
            $table->timestamp('occurred_at')->index();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('crm_analytics_events');
        Schema::dropIfExists('conversation_audit_logs');

        Schema::table('crm_messages', function (Blueprint $table) {
            $table->dropForeign(['ai_reply_suggestion_id']);
        });

        Schema::dropIfExists('ai_reply_suggestions');
        Schema::dropIfExists('kb_articles');
        Schema::dropIfExists('kb_categories');
        Schema::dropIfExists('channel_webhook_events');
        Schema::dropIfExists('crm_messages');

        Schema::table('crm_conversations', function (Blueprint $table) {
            $table->dropConstrainedForeignId('assigned_to');
            $table->dropConstrainedForeignId('handoff_to');
            $table->dropColumn([
                'external_thread_id', 'channel_account', 'ai_mode',
                'handoff_at', 'handoff_reason', 'last_message_at',
                'is_sandbox_channel', 'meta',
            ]);
        });

        Schema::table('ticket_messages', function (Blueprint $table) {
            $table->dropColumn(['delivery_status', 'provider_message_id', 'is_internal', 'meta']);
        });

        Schema::table('support_tickets', function (Blueprint $table) {
            $table->dropConstrainedForeignId('assigned_to');
            $table->dropConstrainedForeignId('escalated_to');
            $table->dropConstrainedForeignId('crm_conversation_id');
            $table->dropColumn([
                'escalated_at', 'escalation_reason', 'category',
                'sla_due_at', 'first_responded_at', 'resolved_at', 'closed_at',
            ]);
        });

        Schema::dropIfExists('customer_segment_members');
        Schema::dropIfExists('customer_segments');

        Schema::table('customer_profiles', function (Blueprint $table) {
            $table->dropColumn(['lifecycle_stage', 'tags', 'last_contacted_at', 'lifecycle_changed_at']);
        });
    }
};
