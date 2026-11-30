<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Checkpoint M7 additive platform operations fields:
 * - Catalog media metadata on product_media
 * - System role protection metadata on roles
 * - AI incidents workflow table
 * - Abandoned cart recovery tracking on carts
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('product_media', function (Blueprint $table): void {
            $table->string('original_filename', 255)->nullable()->after('path');
            $table->string('mime', 64)->nullable()->after('original_filename');
            $table->unsignedBigInteger('size_bytes')->nullable()->after('mime');
            $table->unsignedInteger('width')->nullable()->after('size_bytes');
            $table->unsignedInteger('height')->nullable()->after('width');
        });

        Schema::table('roles', function (Blueprint $table): void {
            $table->boolean('is_system')->default(false)->after('guard_name');
            $table->unsignedSmallInteger('hierarchy_rank')->default(100)->after('is_system');
        });

        Schema::create('ai_incidents', function (Blueprint $table): void {
            $table->id();
            $table->string('incident_ref', 64)->unique();
            $table->foreignId('ai_usage_log_id')->nullable()->constrained('ai_usage_logs')->nullOnDelete();
            $table->foreignId('ai_session_id')->nullable()->constrained('ai_sessions')->nullOnDelete();
            $table->string('severity', 32)->default('medium')->index();
            $table->string('category', 64)->default('provider_error')->index();
            $table->string('status', 32)->default('open')->index();
            $table->string('summary', 512);
            $table->foreignId('acknowledged_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('resolved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('resolved_at')->nullable();
            $table->string('resolution_note', 512)->nullable();
            $table->timestamps();
        });

        Schema::table('carts', function (Blueprint $table): void {
            $table->string('recovery_status', 32)->default('none')->after('coupon_code')->index();
            $table->unsignedInteger('recovery_attempts')->default(0)->after('recovery_status');
            $table->timestamp('last_recovery_sent_at')->nullable()->after('recovery_attempts');
            $table->timestamp('recovered_at')->nullable()->after('last_recovery_sent_at');
        });
    }

    public function down(): void
    {
        Schema::table('carts', function (Blueprint $table): void {
            $table->dropColumn([
                'recovery_status',
                'recovery_attempts',
                'last_recovery_sent_at',
                'recovered_at',
            ]);
        });

        Schema::dropIfExists('ai_incidents');

        Schema::table('roles', function (Blueprint $table): void {
            $table->dropColumn(['is_system', 'hierarchy_rank']);
        });

        Schema::table('product_media', function (Blueprint $table): void {
            $table->dropColumn(['original_filename', 'mime', 'size_bytes', 'width', 'height']);
        });
    }
};
