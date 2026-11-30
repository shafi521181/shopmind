<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('ai_sessions', function (Blueprint $table) {
            $table->string('purpose', 64)->default('shopping_assistant')->after('status')->index();
            $table->string('provider', 32)->default('sandbox')->after('purpose');
            $table->boolean('is_sandbox')->default(true)->after('provider');
            $table->unsignedInteger('message_count')->default(0)->after('is_sandbox');
            $table->unsignedInteger('token_budget')->nullable()->after('message_count');
            $table->unsignedInteger('tokens_used')->default(0)->after('token_budget');
            $table->timestamp('last_activity_at')->nullable()->after('tokens_used');
            $table->timestamp('escalated_at')->nullable()->after('last_activity_at');
            $table->string('escalation_reason')->nullable()->after('escalated_at');
            $table->foreignId('escalated_ticket_id')->nullable()->after('escalation_reason')->constrained('support_tickets')->nullOnDelete();
        });

        Schema::table('ai_messages', function (Blueprint $table) {
            $table->string('locale', 16)->nullable()->after('role');
            $table->json('structured')->nullable()->after('meta');
            $table->unsignedInteger('prompt_tokens')->nullable()->after('structured');
            $table->unsignedInteger('completion_tokens')->nullable()->after('prompt_tokens');
            $table->boolean('grounded')->default(false)->after('completion_tokens');
            $table->json('grounded_product_ids')->nullable()->after('grounded');
        });

        Schema::table('ai_recommendations', function (Blueprint $table) {
            $table->foreignId('product_variant_id')->nullable()->after('product_id')->constrained()->nullOnDelete();
            $table->string('explanation_type', 32)->default('rule')->after('rationale'); // rule|llm|hybrid — not calibrated confidence
            $table->decimal('relevance_score', 8, 4)->nullable()->after('explanation_type'); // ranking score, NOT calibrated probability
            $table->json('constraints_matched')->nullable()->after('relevance_score');
            $table->boolean('verified_against_catalog')->default(false)->after('constraints_matched');
        });

        Schema::create('ai_usage_logs', function (Blueprint $table) {
            $table->id();
            $table->uuid('request_id')->unique();
            $table->foreignId('ai_session_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('endpoint', 64)->index();
            $table->string('provider', 32);
            $table->boolean('is_sandbox')->default(true);
            $table->string('status', 32)->default('ok'); // ok|error|rate_limited|timeout|fallback
            $table->unsignedInteger('latency_ms')->nullable();
            $table->unsignedInteger('prompt_tokens')->nullable();
            $table->unsignedInteger('completion_tokens')->nullable();
            $table->boolean('used_catalog_fallback')->default(false);
            $table->boolean('injection_flagged')->default(false);
            $table->json('meta')->nullable();
            $table->timestamp('occurred_at')->index();
            $table->timestamps();
        });

        Schema::create('ai_evaluation_runs', function (Blueprint $table) {
            $table->id();
            $table->string('run_ref')->unique();
            $table->string('dataset_key', 64);
            $table->unsignedInteger('total_cases')->default(0);
            $table->unsignedInteger('passed_cases')->default(0);
            $table->decimal('grounding_pass_rate', 5, 4)->nullable();
            $table->decimal('retrieval_hit_rate', 5, 4)->nullable();
            $table->json('details')->nullable();
            $table->timestamp('ran_at');
            $table->timestamps();
        });

        Schema::create('ai_search_intents', function (Blueprint $table) {
            $table->id();
            $table->foreignId('ai_session_id')->nullable()->constrained()->nullOnDelete();
            $table->string('raw_query');
            $table->string('locale', 16)->default('en');
            $table->json('extracted'); // intent, filters, budget, preferences
            $table->json('mapped_filters'); // catalog filter keys
            $table->string('source', 32)->default('rules'); // rules|llm
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ai_search_intents');
        Schema::dropIfExists('ai_evaluation_runs');
        Schema::dropIfExists('ai_usage_logs');

        Schema::table('ai_recommendations', function (Blueprint $table) {
            $table->dropConstrainedForeignId('product_variant_id');
            $table->dropColumn([
                'explanation_type', 'relevance_score', 'constraints_matched', 'verified_against_catalog',
            ]);
        });

        Schema::table('ai_messages', function (Blueprint $table) {
            $table->dropColumn([
                'locale', 'structured', 'prompt_tokens', 'completion_tokens', 'grounded', 'grounded_product_ids',
            ]);
        });

        Schema::table('ai_sessions', function (Blueprint $table) {
            $table->dropConstrainedForeignId('escalated_ticket_id');
            $table->dropColumn([
                'purpose', 'provider', 'is_sandbox', 'message_count', 'token_budget', 'tokens_used',
                'last_activity_at', 'escalated_at', 'escalation_reason',
            ]);
        });
    }
};
