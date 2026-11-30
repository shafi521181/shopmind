<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('loyalty_accounts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $table->string('tier_code', 32)->default('standard');
            $table->unsignedBigInteger('points_balance')->default(0);
            $table->string('status', 32)->default('active');
            $table->timestamps();
        });

        Schema::create('loyalty_ledger', function (Blueprint $table) {
            $table->id();
            $table->foreignId('loyalty_account_id')->constrained()->restrictOnDelete();
            $table->string('entry_ref')->unique();
            $table->string('type', 32); // earn|burn|adjust|expire
            $table->bigInteger('points_delta');
            $table->unsignedBigInteger('points_balance_after');
            $table->string('reference_type', 32)->nullable();
            $table->unsignedBigInteger('reference_id')->nullable();
            $table->timestamp('occurred_at');
            $table->timestamps();
        });

        Schema::create('referrals', function (Blueprint $table) {
            $table->id();
            $table->foreignId('referrer_user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('referee_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('code')->unique();
            $table->string('status', 32)->default('pending')->index();
            $table->timestamps();
        });

        Schema::create('gift_cards', function (Blueprint $table) {
            $table->id();
            $table->string('code_hash')->unique(); // never store plaintext code
            $table->string('currency_code', 3)->default('BDT');
            $table->unsignedBigInteger('initial_amount_minor');
            $table->unsignedBigInteger('balance_amount_minor');
            $table->string('status', 32)->default('active')->index();
            $table->timestamp('expires_at')->nullable();
            $table->timestamps();
        });

        Schema::create('store_credit_accounts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $table->string('currency_code', 3)->default('BDT');
            $table->unsignedBigInteger('balance_amount_minor')->default(0);
            $table->timestamps();
        });

        Schema::create('store_credit_ledger', function (Blueprint $table) {
            $table->id();
            $table->foreignId('store_credit_account_id')->constrained()->restrictOnDelete();
            $table->string('entry_ref')->unique();
            $table->string('type', 32);
            $table->bigInteger('amount_minor_delta');
            $table->unsignedBigInteger('balance_after_minor');
            $table->string('currency_code', 3)->default('BDT');
            $table->timestamp('occurred_at');
            $table->timestamps();
        });

        Schema::create('companies', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('slug')->unique();
            $table->string('status', 32)->default('active')->index();
            $table->string('tax_id')->nullable();
            $table->string('billing_email')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('company_contacts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('company_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('name');
            $table->string('email');
            $table->string('phone', 32)->nullable();
            $table->string('role_title')->nullable();
            $table->boolean('is_primary')->default(false);
            $table->timestamps();
        });

        Schema::create('rfqs', function (Blueprint $table) {
            $table->id();
            $table->string('rfq_number')->unique();
            $table->foreignId('company_id')->constrained()->restrictOnDelete();
            $table->foreignId('company_contact_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('status', 32)->default('submitted')->index(); // submitted|reviewing|quoted|closed|cancelled
            $table->text('notes')->nullable();
            $table->timestamp('submitted_at');
            $table->timestamps();
        });

        Schema::create('rfq_lines', function (Blueprint $table) {
            $table->id();
            $table->foreignId('rfq_id')->constrained()->cascadeOnDelete();
            $table->foreignId('product_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('product_variant_id')->nullable()->constrained()->nullOnDelete();
            $table->string('description')->nullable();
            $table->unsignedInteger('quantity');
            $table->timestamps();
        });

        Schema::create('rfq_attachments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('rfq_id')->constrained()->cascadeOnDelete();
            $table->string('path');
            $table->string('original_name');
            $table->string('mime_type', 128)->nullable();
            $table->unsignedBigInteger('size_bytes')->nullable();
            $table->timestamps();
        });

        Schema::create('quotations', function (Blueprint $table) {
            $table->id();
            $table->string('quote_number')->unique();
            $table->foreignId('rfq_id')->constrained()->restrictOnDelete();
            $table->string('status', 32)->default('draft')->index(); // draft|sent|accepted|rejected|expired
            $table->string('currency_code', 3)->default('BDT');
            $table->unsignedBigInteger('total_amount_minor')->default(0);
            $table->timestamp('valid_until')->nullable();
            $table->timestamps();
        });

        Schema::create('quotation_lines', function (Blueprint $table) {
            $table->id();
            $table->foreignId('quotation_id')->constrained()->cascadeOnDelete();
            $table->foreignId('rfq_line_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('product_variant_id')->nullable()->constrained()->nullOnDelete();
            $table->unsignedInteger('quantity');
            $table->unsignedBigInteger('unit_price_amount_minor');
            $table->unsignedBigInteger('line_total_amount_minor');
            $table->timestamps();
        });

        Schema::create('pos_registers', function (Blueprint $table) {
            $table->id();
            $table->string('code')->unique();
            $table->string('name');
            $table->foreignId('warehouse_id')->nullable()->constrained()->nullOnDelete();
            $table->string('status', 32)->default('active');
            $table->timestamps();
        });

        Schema::create('pos_shifts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('pos_register_id')->constrained()->restrictOnDelete();
            $table->foreignId('opened_by')->constrained('users')->restrictOnDelete();
            $table->foreignId('closed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('status', 32)->default('open')->index();
            $table->unsignedBigInteger('opening_float_amount_minor')->default(0);
            $table->unsignedBigInteger('closing_cash_amount_minor')->nullable();
            $table->string('currency_code', 3)->default('BDT');
            $table->timestamp('opened_at');
            $table->timestamp('closed_at')->nullable();
            $table->timestamps();
        });

        Schema::create('pos_sales', function (Blueprint $table) {
            $table->id();
            $table->string('pos_sale_ref')->unique();
            $table->foreignId('pos_shift_id')->constrained()->restrictOnDelete();
            $table->foreignId('order_id')->nullable()->constrained()->nullOnDelete();
            $table->string('currency_code', 3)->default('BDT');
            $table->unsignedBigInteger('total_amount_minor');
            $table->timestamp('sold_at');
            $table->timestamps();
        });

        Schema::create('invoices', function (Blueprint $table) {
            $table->id();
            $table->string('invoice_number')->unique();
            $table->foreignId('order_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('company_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('status', 32)->default('draft')->index(); // draft|issued|paid|void|overdue
            $table->string('currency_code', 3)->default('BDT');
            $table->unsignedBigInteger('subtotal_amount_minor')->default(0);
            $table->unsignedBigInteger('tax_amount_minor')->default(0);
            $table->unsignedBigInteger('total_amount_minor')->default(0);
            $table->date('issue_date')->nullable();
            $table->date('due_date')->nullable();
            $table->timestamps();
        });

        Schema::create('invoice_lines', function (Blueprint $table) {
            $table->id();
            $table->foreignId('invoice_id')->constrained()->cascadeOnDelete();
            $table->string('description');
            $table->unsignedInteger('quantity')->default(1);
            $table->unsignedBigInteger('unit_amount_minor');
            $table->unsignedBigInteger('line_total_amount_minor');
            $table->timestamps();
        });

        Schema::create('receivables', function (Blueprint $table) {
            $table->id();
            $table->foreignId('invoice_id')->unique()->constrained()->restrictOnDelete();
            $table->string('status', 32)->default('open')->index(); // open|partial|settled|written_off
            $table->unsignedBigInteger('balance_amount_minor');
            $table->string('currency_code', 3)->default('BDT');
            $table->timestamps();
        });

        Schema::create('reconciliation_records', function (Blueprint $table) {
            $table->id();
            $table->string('reconciliation_ref')->unique();
            $table->string('source', 64); // gateway|bank|manual
            $table->string('status', 32)->default('posted');
            $table->json('payload')->nullable();
            $table->timestamp('reconciled_at');
            $table->foreignId('reconciled_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('reconciliation_records');
        Schema::dropIfExists('receivables');
        Schema::dropIfExists('invoice_lines');
        Schema::dropIfExists('invoices');
        Schema::dropIfExists('pos_sales');
        Schema::dropIfExists('pos_shifts');
        Schema::dropIfExists('pos_registers');
        Schema::dropIfExists('quotation_lines');
        Schema::dropIfExists('quotations');
        Schema::dropIfExists('rfq_attachments');
        Schema::dropIfExists('rfq_lines');
        Schema::dropIfExists('rfqs');
        Schema::dropIfExists('company_contacts');
        Schema::dropIfExists('companies');
        Schema::dropIfExists('store_credit_ledger');
        Schema::dropIfExists('store_credit_accounts');
        Schema::dropIfExists('gift_cards');
        Schema::dropIfExists('referrals');
        Schema::dropIfExists('loyalty_ledger');
        Schema::dropIfExists('loyalty_accounts');
    }
};
