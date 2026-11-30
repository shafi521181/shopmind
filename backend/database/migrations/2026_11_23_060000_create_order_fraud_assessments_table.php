<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('order_fraud_assessments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->unique()->constrained()->cascadeOnDelete();
            $table->unsignedTinyInteger('score'); // 0-100
            $table->string('band', 16)->index(); // low|medium|high
            $table->json('reasons'); // [{code, points, detail}]
            $table->json('signal_snapshot')->nullable(); // privacy-safe counts only
            $table->string('ruleset_version', 32);
            $table->string('source_content_hash', 64)->index();
            $table->boolean('advisory_only')->default(true);
            $table->string('review_status', 32)->default('none')->index(); // none|open|cleared|confirmed_risk
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();
            $table->string('review_note', 500)->nullable();
            $table->timestamp('assessed_at')->nullable()->index();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('order_fraud_assessments');
    }
};
