<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('payment_attempts', function (Blueprint $table) {
            $table->string('provider_session_id')->nullable()->index()->after('provider');
            $table->string('redirect_url')->nullable()->after('provider_payload');
            $table->boolean('is_sandbox')->default(true)->after('status');
            $table->timestamp('finalized_at')->nullable()->after('attempted_at');
        });

        Schema::table('payment_transactions', function (Blueprint $table) {
            $table->string('idempotency_key')->nullable()->unique()->after('transaction_ref');
            $table->json('raw_provider_payload')->nullable()->after('provider_txn_id');
            $table->boolean('is_sandbox')->default(true)->after('status');
        });

        Schema::create('payment_webhook_events', function (Blueprint $table) {
            $table->id();
            $table->uuid('event_uuid')->unique();
            $table->string('provider', 64)->index();
            $table->string('provider_event_id')->nullable();
            $table->string('idempotency_key')->unique();
            $table->string('signature_status', 32)->default('unverified'); // verified|invalid|skipped_sandbox
            $table->string('processing_status', 32)->default('pending')->index(); // pending|processed|ignored|failed
            $table->json('payload');
            $table->string('related_attempt_ref')->nullable()->index();
            $table->text('error_message')->nullable();
            $table->timestamp('received_at');
            $table->timestamp('processed_at')->nullable();
            $table->timestamps();
            $table->unique(['provider', 'provider_event_id']);
        });

        Schema::create('cod_collections', function (Blueprint $table) {
            $table->id();
            $table->string('collection_ref')->unique();
            $table->foreignId('order_id')->constrained()->restrictOnDelete();
            $table->foreignId('shipment_id')->nullable()->constrained()->nullOnDelete();
            $table->string('currency_code', 3)->default('BDT');
            $table->unsignedBigInteger('amount_due_minor');
            $table->unsignedBigInteger('amount_collected_minor')->default(0);
            $table->string('collection_status', 32)->default('due')->index(); // due|collected|partial|failed|waived
            $table->string('delivery_status', 32)->default('pending')->index(); // pending|delivered|failed — independent of collection
            $table->timestamp('collected_at')->nullable();
            $table->foreignId('collected_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('courier_code', 64)->nullable();
            $table->timestamps();
            $table->unique('order_id');
        });

        Schema::create('cod_remittances', function (Blueprint $table) {
            $table->id();
            $table->string('remittance_ref')->unique();
            $table->string('courier_code', 64);
            $table->string('currency_code', 3)->default('BDT');
            $table->unsignedBigInteger('gross_amount_minor');
            $table->unsignedBigInteger('fee_amount_minor')->default(0);
            $table->unsignedBigInteger('net_amount_minor');
            $table->string('status', 32)->default('pending')->index(); // pending|received|reconciled|disputed
            $table->date('remittance_date')->nullable();
            $table->timestamp('reconciled_at')->nullable();
            $table->foreignId('reconciled_by')->nullable()->constrained('users')->nullOnDelete();
            $table->json('meta')->nullable();
            $table->timestamps();
        });

        Schema::create('cod_remittance_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('cod_remittance_id')->constrained('cod_remittances')->cascadeOnDelete();
            $table->foreignId('cod_collection_id')->constrained('cod_collections')->restrictOnDelete();
            $table->unsignedBigInteger('amount_minor');
            $table->timestamps();
            $table->unique(['cod_remittance_id', 'cod_collection_id'], 'cod_remittance_collection_uq');
        });

        Schema::table('shipments', function (Blueprint $table) {
            $table->string('shipping_provider', 64)->nullable()->after('carrier_code');
            $table->string('provider_shipment_id')->nullable()->index()->after('shipping_provider');
            $table->boolean('is_sandbox')->default(true)->after('status');
            $table->json('provider_meta')->nullable()->after('exception_note');
        });

        Schema::table('returns', function (Blueprint $table) {
            $table->timestamp('authorized_at')->nullable()->after('requested_at');
            $table->foreignId('authorized_by')->nullable()->after('authorized_at')->constrained('users')->nullOnDelete();
            $table->timestamp('received_at')->nullable()->after('authorized_by');
            $table->string('restock_decision', 32)->nullable()->after('reason_code'); // restock|dispose|pending
            $table->boolean('refund_approved')->default(false)->after('restock_decision');
            $table->foreignId('refund_approved_by')->nullable()->after('refund_approved')->constrained('users')->nullOnDelete();
            $table->timestamp('refund_approved_at')->nullable()->after('refund_approved_by');
        });

        Schema::table('refunds', function (Blueprint $table) {
            $table->string('idempotency_key')->nullable()->unique()->after('refund_ref');
            $table->string('provider', 64)->nullable()->after('status');
            $table->string('provider_refund_id')->nullable()->index()->after('provider');
            $table->boolean('is_sandbox')->default(true)->after('provider_refund_id');
            $table->json('provider_payload')->nullable()->after('is_sandbox');
            $table->foreignId('approved_by')->nullable()->after('posted_at')->constrained('users')->nullOnDelete();
            $table->timestamp('approved_at')->nullable()->after('approved_by');
        });

        Schema::create('customer_notification_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('channel', 32); // mail|sms|in_app|log
            $table->string('template_key', 64);
            $table->string('subject_type', 64)->nullable();
            $table->unsignedBigInteger('subject_id')->nullable();
            $table->string('recipient')->nullable();
            $table->json('payload')->nullable();
            $table->string('status', 32)->default('sent'); // sent|failed|skipped
            $table->timestamp('sent_at');
            $table->timestamps();
            $table->index(['subject_type', 'subject_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('customer_notification_logs');

        Schema::table('refunds', function (Blueprint $table) {
            $table->dropConstrainedForeignId('approved_by');
            $table->dropColumn([
                'idempotency_key', 'provider', 'provider_refund_id',
                'is_sandbox', 'provider_payload', 'approved_at',
            ]);
        });

        Schema::table('returns', function (Blueprint $table) {
            $table->dropConstrainedForeignId('authorized_by');
            $table->dropConstrainedForeignId('refund_approved_by');
            $table->dropColumn([
                'authorized_at', 'received_at', 'restock_decision',
                'refund_approved', 'refund_approved_at',
            ]);
        });

        Schema::table('shipments', function (Blueprint $table) {
            $table->dropColumn(['shipping_provider', 'provider_shipment_id', 'is_sandbox', 'provider_meta']);
        });

        Schema::dropIfExists('cod_remittance_items');
        Schema::dropIfExists('cod_remittances');
        Schema::dropIfExists('cod_collections');
        Schema::dropIfExists('payment_webhook_events');

        Schema::table('payment_transactions', function (Blueprint $table) {
            $table->dropColumn(['idempotency_key', 'raw_provider_payload', 'is_sandbox']);
        });

        Schema::table('payment_attempts', function (Blueprint $table) {
            $table->dropColumn(['provider_session_id', 'redirect_url', 'is_sandbox', 'finalized_at']);
        });
    }
};
