<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * ABANDON-1 — recovery tokens, send idempotency, guest email consent.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('carts', function (Blueprint $table): void {
            if (! Schema::hasColumn('carts', 'recovery_suppress_reason')) {
                $table->string('recovery_suppress_reason', 64)->nullable()->after('recovered_at');
            }
            if (! Schema::hasColumn('carts', 'recovery_clicked_at')) {
                $table->timestamp('recovery_clicked_at')->nullable()->after('recovery_suppress_reason');
            }
        });

        Schema::create('cart_recovery_tokens', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('cart_id')->constrained('carts')->cascadeOnDelete();
            $table->string('token_hash', 64)->unique();
            $table->unsignedInteger('attempt_no');
            $table->timestamp('expires_at')->index();
            $table->timestamp('used_at')->nullable();
            $table->timestamp('revoked_at')->nullable();
            $table->timestamps();
            $table->index(['cart_id', 'attempt_no']);
        });

        Schema::create('cart_recovery_sends', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('cart_id')->constrained('carts')->cascadeOnDelete();
            $table->unsignedInteger('attempt_no');
            $table->string('idempotency_key', 64)->unique();
            $table->string('status', 32)->default('queued')->index(); // queued|sent|failed|suppressed
            $table->string('suppress_reason', 64)->nullable();
            $table->string('transport', 16)->default('mock'); // mock|smtp
            $table->string('recipient_hash', 64)->nullable();
            $table->string('recipient_masked', 128)->nullable();
            $table->foreignId('recovery_token_id')->nullable()->constrained('cart_recovery_tokens')->nullOnDelete();
            $table->foreignId('notification_log_id')->nullable()->constrained('customer_notification_logs')->nullOnDelete();
            $table->string('error_code', 64)->nullable();
            $table->timestamp('queued_at')->nullable();
            $table->timestamp('sent_at')->nullable();
            $table->timestamp('failed_at')->nullable();
            $table->timestamps();
            $table->unique(['cart_id', 'attempt_no']);
        });

        Schema::create('email_consent_records', function (Blueprint $table): void {
            $table->id();
            $table->string('email_normalized', 255)->index();
            $table->string('email_hash', 64)->index();
            $table->string('purpose', 64);
            $table->string('status', 32); // granted|revoked
            $table->string('source', 64)->nullable();
            $table->string('policy_version', 32)->nullable();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('captured_at');
            $table->timestamps();
            $table->index(['email_hash', 'purpose', 'captured_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('cart_recovery_sends');
        Schema::dropIfExists('cart_recovery_tokens');
        Schema::dropIfExists('email_consent_records');

        Schema::table('carts', function (Blueprint $table): void {
            $cols = array_values(array_filter(
                ['recovery_clicked_at', 'recovery_suppress_reason'],
                fn (string $c) => Schema::hasColumn('carts', $c),
            ));
            if ($cols !== []) {
                $table->dropColumn($cols);
            }
        });
    }
};
