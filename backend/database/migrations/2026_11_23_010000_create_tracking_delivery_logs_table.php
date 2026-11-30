<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('tracking_delivery_logs', function (Blueprint $table) {
            $table->id();
            $table->string('channel', 32); // ga4|meta_capi|meta_browser
            $table->string('event_name', 64);
            $table->string('event_id', 128);
            $table->string('idempotency_key')->unique();
            $table->foreignId('order_id')->nullable()->constrained()->nullOnDelete();
            $table->string('order_number')->nullable()->index();
            $table->string('status', 32)->default('queued'); // queued|sent|skipped|failed
            $table->string('skip_reason', 64)->nullable();
            $table->unsignedTinyInteger('attempt_count')->default(0);
            $table->json('payload_sanitized')->nullable();
            $table->json('response_sanitized')->nullable();
            $table->timestamp('sent_at')->nullable();
            $table->timestamps();

            $table->unique(['channel', 'event_name', 'event_id'], 'tracking_delivery_dedupe');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tracking_delivery_logs');
    }
};
