<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('product_review_summaries', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')->unique()->constrained()->cascadeOnDelete();
            $table->string('status', 32)->index(); // pending|ready|insufficient|stale|failed
            $table->unsignedInteger('source_review_count')->default(0);
            $table->string('source_content_hash', 64)->nullable()->index();
            $table->string('overall_sentiment', 32)->nullable();
            $table->decimal('average_rating', 3, 2)->nullable();
            $table->text('summary_text')->nullable();
            $table->json('positives')->nullable();
            $table->json('complaints')->nullable();
            $table->string('provider', 32)->nullable();
            $table->string('model', 64)->nullable();
            $table->string('summary_version', 32)->nullable();
            $table->boolean('is_ai_generated')->default(true);
            $table->string('label', 120)->nullable();
            $table->text('error_message')->nullable();
            $table->timestamp('generated_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('product_review_summaries');
    }
};
