<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('support_tickets', function (Blueprint $table) {
            $table->id();
            $table->string('ticket_number')->unique();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('order_id')->nullable()->constrained()->nullOnDelete();
            $table->string('email');
            $table->string('subject');
            $table->string('status', 32)->default('open')->index(); // open|pending|resolved|closed
            $table->string('priority', 32)->default('normal');
            $table->string('channel', 32)->default('web'); // web|email|ai_escalation
            $table->timestamps();
        });

        Schema::create('ticket_messages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('support_ticket_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('author_type', 32); // customer|staff|system
            $table->text('body');
            $table->timestamp('sent_at');
            $table->timestamps();
        });

        Schema::create('crm_conversations', function (Blueprint $table) {
            $table->id();
            $table->string('conversation_ref')->unique();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('support_ticket_id')->nullable()->constrained()->nullOnDelete();
            $table->string('channel', 32);
            $table->string('status', 32)->default('open')->index();
            $table->timestamps();
        });

        Schema::create('crm_message_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('crm_conversation_id')->constrained()->cascadeOnDelete();
            $table->string('event_type', 64);
            $table->json('payload')->nullable();
            $table->timestamp('occurred_at');
            $table->timestamps();
            $table->index(['crm_conversation_id', 'occurred_at']);
        });

        Schema::create('ai_sessions', function (Blueprint $table) {
            $table->id();
            $table->uuid('session_token')->unique();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('locale', 16)->default('en');
            $table->string('status', 32)->default('active')->index(); // active|closed|escalated
            $table->json('context')->nullable();
            $table->timestamps();
        });

        Schema::create('ai_messages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('ai_session_id')->constrained()->cascadeOnDelete();
            $table->string('role', 32); // user|assistant|system
            $table->text('content');
            $table->json('meta')->nullable();
            $table->timestamp('sent_at');
            $table->timestamps();
            $table->index(['ai_session_id', 'sent_at']);
        });

        Schema::create('ai_recommendations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('ai_session_id')->constrained()->cascadeOnDelete();
            $table->foreignId('product_id')->nullable()->constrained()->nullOnDelete();
            $table->string('rationale')->nullable();
            $table->string('status', 32)->default('suggested')->index(); // suggested|approved|rejected|shown
            $table->unsignedInteger('rank')->default(0);
            $table->timestamps();
        });

        Schema::create('ai_recommendation_approvals', function (Blueprint $table) {
            $table->id();
            $table->foreignId('ai_recommendation_id')->constrained()->cascadeOnDelete();
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('decision', 32); // approved|rejected
            $table->string('note')->nullable();
            $table->timestamp('reviewed_at');
            $table->timestamps();
        });

        Schema::create('cms_pages', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->string('slug')->unique();
            $table->string('status', 32)->default('draft')->index(); // draft|published|archived
            $table->string('template', 64)->nullable();
            $table->timestamp('published_at')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('cms_sections', function (Blueprint $table) {
            $table->id();
            $table->foreignId('cms_page_id')->constrained()->cascadeOnDelete();
            $table->string('type', 64);
            $table->string('key', 64);
            $table->json('content');
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();
            $table->unique(['cms_page_id', 'key']);
        });

        Schema::create('cms_articles', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->string('slug')->unique();
            $table->string('status', 32)->default('draft')->index();
            $table->string('excerpt')->nullable();
            $table->longText('body')->nullable();
            $table->string('hero_image_path')->nullable();
            $table->timestamp('published_at')->nullable()->index();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('cms_revisions', function (Blueprint $table) {
            $table->id();
            $table->string('revisable_type', 32); // page|article|section
            $table->unsignedBigInteger('revisable_id');
            $table->unsignedInteger('version');
            $table->json('snapshot');
            $table->foreignId('editor_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('created_at')->useCurrent();
            $table->index(['revisable_type', 'revisable_id', 'version']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('cms_revisions');
        Schema::dropIfExists('cms_articles');
        Schema::dropIfExists('cms_sections');
        Schema::dropIfExists('cms_pages');
        Schema::dropIfExists('ai_recommendation_approvals');
        Schema::dropIfExists('ai_recommendations');
        Schema::dropIfExists('ai_messages');
        Schema::dropIfExists('ai_sessions');
        Schema::dropIfExists('crm_message_events');
        Schema::dropIfExists('crm_conversations');
        Schema::dropIfExists('ticket_messages');
        Schema::dropIfExists('support_tickets');
    }
};
