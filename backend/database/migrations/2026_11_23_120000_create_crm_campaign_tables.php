<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('crm_campaigns', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('channel', 32)->default('email');
            $table->string('consent_purpose', 64)->default('marketing_email');
            $table->foreignId('customer_segment_id')->nullable()->constrained('customer_segments')->nullOnDelete();
            $table->string('subject');
            $table->text('body_text');
            $table->string('status', 32)->default('draft'); // draft|scheduled|sending|paused|completed|failed
            $table->timestamp('scheduled_at')->nullable();
            $table->timestamp('started_at')->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->timestamp('paused_at')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->unsignedInteger('queued_count')->default(0);
            $table->unsignedInteger('sent_count')->default(0);
            $table->unsignedInteger('failed_count')->default(0);
            $table->unsignedInteger('suppressed_count')->default(0);
            $table->string('last_error', 500)->nullable();
            $table->json('meta')->nullable();
            $table->timestamps();
            $table->softDeletes();
            $table->index(['status', 'scheduled_at']);
        });

        Schema::create('crm_campaign_recipients', function (Blueprint $table) {
            $table->id();
            $table->foreignId('crm_campaign_id')->constrained('crm_campaigns')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('email');
            $table->string('status', 32)->default('pending'); // pending|queued|sent|failed|suppressed
            $table->string('suppression_reason', 64)->nullable();
            $table->string('idempotency_key', 64);
            $table->string('message_id', 64)->nullable();
            $table->string('transport_mode', 16)->nullable(); // mock|smtp
            $table->unsignedTinyInteger('attempts')->default(0);
            $table->timestamp('queued_at')->nullable();
            $table->timestamp('sent_at')->nullable();
            $table->timestamp('last_attempt_at')->nullable();
            $table->string('last_error', 500)->nullable();
            $table->timestamps();

            $table->unique(['crm_campaign_id', 'user_id'], 'crm_campaign_recipients_campaign_user_unique');
            $table->unique('idempotency_key');
            $table->index(['crm_campaign_id', 'status']);
        });

        Schema::create('crm_email_suppressions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('email')->nullable();
            $table->string('reason', 64); // unsubscribed|bounced|invalid|manual
            $table->string('source', 64)->nullable();
            $table->foreignId('crm_campaign_id')->nullable()->constrained('crm_campaigns')->nullOnDelete();
            $table->timestamp('suppressed_at');
            $table->timestamps();
            $table->unique(['email', 'reason']);
            $table->index(['user_id', 'reason']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('crm_email_suppressions');
        Schema::dropIfExists('crm_campaign_recipients');
        Schema::dropIfExists('crm_campaigns');
    }
};
