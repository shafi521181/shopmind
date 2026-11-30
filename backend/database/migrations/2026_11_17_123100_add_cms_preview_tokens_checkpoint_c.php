<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Checkpoint C — short-lived staff preview tokens for draft CMS pages.
 * Additive only; does not alter Phase 20 / Checkpoint B tables destructively.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cms_preview_tokens', function (Blueprint $table) {
            $table->id();
            $table->string('token_hash', 64)->unique();
            $table->foreignId('cms_page_id')->constrained('cms_pages')->cascadeOnDelete();
            $table->unsignedInteger('revision_version')->nullable();
            $table->string('locale', 16)->default('en');
            $table->string('device', 16)->default('desktop'); // desktop|mobile
            $table->timestamp('expires_at')->index();
            $table->timestamp('revoked_at')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->json('meta')->nullable();
            $table->timestamps();
            $table->index(['cms_page_id', 'expires_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('cms_preview_tokens');
    }
};
