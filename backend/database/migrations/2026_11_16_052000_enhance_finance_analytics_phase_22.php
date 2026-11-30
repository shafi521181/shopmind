<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('product_variants', function (Blueprint $table) {
            $table->unsignedBigInteger('cost_amount_minor')->nullable()->after('compare_at_amount_minor');
        });

        Schema::create('finance_periods', function (Blueprint $table) {
            $table->id();
            $table->string('period_key', 16)->unique(); // YYYY-MM Asia/Dhaka
            $table->date('starts_on');
            $table->date('ends_on');
            $table->string('status', 32)->default('open')->index(); // open|soft_closed|closed
            $table->foreignId('closed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('closed_at')->nullable();
            $table->text('close_notes')->nullable();
            $table->timestamps();
        });

        Schema::table('payment_settlements', function (Blueprint $table) {
            $table->string('idempotency_key')->nullable()->unique()->after('settlement_ref');
            $table->string('batch_ref')->nullable()->index()->after('idempotency_key');
            $table->string('bank_reference')->nullable()->after('batch_ref');
            $table->foreignId('imported_by')->nullable()->after('status')->constrained('users')->nullOnDelete();
            $table->timestamp('imported_at')->nullable()->after('imported_by');
            $table->json('payload')->nullable()->after('imported_at');
            $table->string('reconciliation_status', 32)->default('unmatched')->after('payload')->index();
        });

        Schema::create('payment_settlement_lines', function (Blueprint $table) {
            $table->id();
            $table->foreignId('payment_settlement_id')->constrained()->cascadeOnDelete();
            $table->foreignId('payment_transaction_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('order_id')->nullable()->constrained()->nullOnDelete();
            $table->string('provider_txn_id')->nullable()->index();
            $table->bigInteger('amount_minor');
            $table->string('match_status', 32)->default('unmatched');
            $table->string('notes')->nullable();
            $table->timestamps();
            $table->unique(['payment_settlement_id', 'provider_txn_id'], 'settlement_line_provider_uq');
        });

        Schema::create('bank_statement_imports', function (Blueprint $table) {
            $table->id();
            $table->string('import_ref')->unique();
            $table->string('idempotency_key')->nullable()->unique();
            $table->string('bank_name')->nullable();
            $table->string('account_mask', 32)->nullable();
            $table->string('currency_code', 3)->default('BDT');
            $table->date('statement_from');
            $table->date('statement_to');
            $table->string('status', 32)->default('imported');
            $table->foreignId('imported_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('imported_at');
            $table->json('meta')->nullable();
            $table->timestamps();
        });

        Schema::create('bank_statement_lines', function (Blueprint $table) {
            $table->id();
            $table->foreignId('bank_statement_import_id')->constrained()->cascadeOnDelete();
            $table->date('value_date');
            $table->string('description');
            $table->bigInteger('amount_minor');
            $table->string('bank_txn_ref')->nullable()->index();
            $table->string('match_status', 32)->default('unmatched')->index();
            $table->foreignId('payment_settlement_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('cod_remittance_id')->nullable()->constrained()->nullOnDelete();
            $table->timestamps();
        });

        Schema::table('reconciliation_records', function (Blueprint $table) {
            $table->string('type', 64)->default('manual')->after('source')->index();
            $table->string('period_key', 16)->nullable()->after('type')->index();
            $table->string('exception_status', 32)->default('none')->after('status');
            $table->bigInteger('expected_amount_minor')->nullable()->after('exception_status');
            $table->bigInteger('actual_amount_minor')->nullable()->after('expected_amount_minor');
            $table->bigInteger('variance_amount_minor')->nullable()->after('actual_amount_minor');
            $table->string('currency_code', 3)->default('BDT')->after('variance_amount_minor');
            $table->foreignId('finance_period_id')->nullable()->after('currency_code')->constrained('finance_periods')->nullOnDelete();
        });

        Schema::create('reconciliation_exceptions', function (Blueprint $table) {
            $table->id();
            $table->string('exception_ref')->unique();
            $table->foreignId('reconciliation_record_id')->nullable()->constrained()->nullOnDelete();
            $table->string('source_type', 64);
            $table->unsignedBigInteger('source_id')->nullable();
            $table->string('status', 32)->default('open')->index();
            $table->string('reason_code', 64);
            $table->text('notes')->nullable();
            $table->bigInteger('amount_minor')->default(0);
            $table->string('currency_code', 3)->default('BDT');
            $table->foreignId('assigned_to')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('resolved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('resolved_at')->nullable();
            $table->timestamps();
            $table->index(['source_type', 'source_id']);
        });

        Schema::create('credit_notes', function (Blueprint $table) {
            $table->id();
            $table->string('credit_note_number')->unique();
            $table->foreignId('invoice_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('order_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('company_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('refund_id')->nullable()->constrained()->nullOnDelete();
            $table->string('status', 32)->default('draft')->index();
            $table->string('currency_code', 3)->default('BDT');
            $table->unsignedBigInteger('total_amount_minor')->default(0);
            $table->string('reason')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('issued_at')->nullable();
            $table->timestamps();
        });

        Schema::create('credit_note_lines', function (Blueprint $table) {
            $table->id();
            $table->foreignId('credit_note_id')->constrained()->cascadeOnDelete();
            $table->string('description');
            $table->unsignedInteger('quantity')->default(1);
            $table->unsignedBigInteger('unit_amount_minor');
            $table->unsignedBigInteger('line_total_amount_minor');
            $table->timestamps();
        });

        Schema::create('chargebacks', function (Blueprint $table) {
            $table->id();
            $table->string('chargeback_ref')->unique();
            $table->foreignId('order_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('payment_transaction_id')->nullable()->constrained()->nullOnDelete();
            $table->string('provider', 64);
            $table->string('provider_case_id')->nullable()->index();
            $table->string('status', 32)->default('opened')->index();
            $table->unsignedBigInteger('amount_minor');
            $table->string('currency_code', 3)->default('BDT');
            $table->string('reason_code')->nullable();
            $table->timestamp('opened_at');
            $table->timestamp('resolved_at')->nullable();
            $table->json('meta')->nullable();
            $table->timestamps();
        });

        Schema::create('finance_approvals', function (Blueprint $table) {
            $table->id();
            $table->string('approval_ref')->unique();
            $table->string('subject_type', 64);
            $table->unsignedBigInteger('subject_id');
            $table->string('action', 64);
            $table->string('status', 32)->default('pending')->index();
            $table->foreignId('requested_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('decided_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('decided_at')->nullable();
            $table->text('notes')->nullable();
            $table->json('payload')->nullable();
            $table->timestamps();
            $table->index(['subject_type', 'subject_id']);
        });

        Schema::create('finance_export_jobs', function (Blueprint $table) {
            $table->id();
            $table->string('export_ref')->unique();
            $table->string('export_type', 64);
            $table->string('status', 32)->default('queued');
            $table->foreignId('requested_by')->constrained('users')->restrictOnDelete();
            $table->json('filters')->nullable();
            $table->json('result_meta')->nullable();
            $table->string('download_path')->nullable();
            $table->timestamp('ready_at')->nullable();
            $table->timestamps();
        });

        Schema::create('analytics_daily_rollups', function (Blueprint $table) {
            $table->id();
            $table->date('metric_date');
            $table->string('channel', 32)->default('all');
            $table->string('metric_key', 64);
            $table->bigInteger('value_minor_or_count');
            $table->string('unit', 32)->default('count');
            $table->json('dimensions')->nullable();
            $table->timestamp('computed_at');
            $table->timestamps();
            $table->unique(['metric_date', 'channel', 'metric_key'], 'analytics_daily_uq');
        });

        Schema::create('analytics_job_runs', function (Blueprint $table) {
            $table->id();
            $table->string('job_ref')->unique();
            $table->string('job_type', 64);
            $table->date('target_date')->nullable();
            $table->string('status', 32)->default('running');
            $table->json('meta')->nullable();
            $table->timestamp('started_at');
            $table->timestamp('finished_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('analytics_job_runs');
        Schema::dropIfExists('analytics_daily_rollups');
        Schema::dropIfExists('finance_export_jobs');
        Schema::dropIfExists('finance_approvals');
        Schema::dropIfExists('chargebacks');
        Schema::dropIfExists('credit_note_lines');
        Schema::dropIfExists('credit_notes');
        Schema::dropIfExists('reconciliation_exceptions');

        Schema::table('reconciliation_records', function (Blueprint $table) {
            $table->dropConstrainedForeignId('finance_period_id');
            $table->dropColumn([
                'type', 'period_key', 'exception_status',
                'expected_amount_minor', 'actual_amount_minor', 'variance_amount_minor', 'currency_code',
            ]);
        });

        Schema::dropIfExists('bank_statement_lines');
        Schema::dropIfExists('bank_statement_imports');
        Schema::dropIfExists('payment_settlement_lines');

        Schema::table('payment_settlements', function (Blueprint $table) {
            $table->dropConstrainedForeignId('imported_by');
            $table->dropColumn([
                'idempotency_key', 'batch_ref', 'bank_reference', 'imported_at',
                'payload', 'reconciliation_status',
            ]);
        });

        Schema::dropIfExists('finance_periods');

        Schema::table('product_variants', function (Blueprint $table) {
            $table->dropColumn(['cost_amount_minor']);
        });
    }
};
