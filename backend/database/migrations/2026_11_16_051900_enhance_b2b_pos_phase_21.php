<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('companies', function (Blueprint $table) {
            $table->string('currency_code', 3)->default('BDT')->after('billing_email');
            $table->unsignedBigInteger('credit_limit_amount_minor')->default(0)->after('currency_code');
            $table->unsignedBigInteger('credit_used_amount_minor')->default(0)->after('credit_limit_amount_minor');
            $table->unsignedInteger('payment_terms_days')->default(30)->after('credit_used_amount_minor');
            $table->foreignId('account_manager_id')->nullable()->after('payment_terms_days')->constrained('users')->nullOnDelete();
            $table->json('meta')->nullable()->after('account_manager_id');
        });

        Schema::table('orders', function (Blueprint $table) {
            $table->foreignId('company_id')->nullable()->after('user_id')->constrained()->nullOnDelete();
            $table->foreignId('quotation_id')->nullable()->after('company_id')->constrained()->nullOnDelete();
            $table->string('channel', 32)->default('storefront')->after('quotation_id')->index(); // storefront|b2b|pos
        });

        Schema::create('corporate_price_lists', function (Blueprint $table) {
            $table->id();
            $table->string('code')->unique();
            $table->string('name');
            $table->string('currency_code', 3)->default('BDT');
            $table->boolean('is_active')->default(true);
            $table->timestamp('starts_at')->nullable();
            $table->timestamp('ends_at')->nullable();
            $table->timestamps();
        });

        Schema::create('corporate_price_list_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('corporate_price_list_id')->constrained()->cascadeOnDelete();
            $table->foreignId('product_variant_id')->constrained()->restrictOnDelete();
            $table->unsignedBigInteger('unit_price_amount_minor');
            $table->unsignedInteger('min_quantity')->default(1);
            $table->timestamps();
            $table->unique(['corporate_price_list_id', 'product_variant_id', 'min_quantity'], 'corp_price_item_uq');
        });

        Schema::create('corporate_contracts', function (Blueprint $table) {
            $table->id();
            $table->string('contract_number')->unique();
            $table->foreignId('company_id')->constrained()->restrictOnDelete();
            $table->foreignId('corporate_price_list_id')->nullable()->constrained()->nullOnDelete();
            $table->string('status', 32)->default('draft')->index(); // draft|active|expired|cancelled
            $table->timestamp('starts_at')->nullable();
            $table->timestamp('ends_at')->nullable();
            $table->json('pricing_rules')->nullable(); // percent_off catalog, fixed overrides
            $table->timestamps();
        });

        Schema::table('companies', function (Blueprint $table) {
            $table->foreignId('default_price_list_id')->nullable()->after('meta')->constrained('corporate_price_lists')->nullOnDelete();
        });

        Schema::table('rfqs', function (Blueprint $table) {
            $table->foreignId('assigned_to')->nullable()->after('user_id')->constrained('users')->nullOnDelete();
            $table->timestamp('assigned_at')->nullable()->after('assigned_to');
            $table->string('buyer_po_reference')->nullable()->after('notes'); // buyer PO ≠ supplier procurement PO
            $table->string('priority', 32)->default('normal')->after('buyer_po_reference');
        });

        Schema::table('quotations', function (Blueprint $table) {
            $table->foreignId('company_id')->nullable()->after('rfq_id')->constrained()->nullOnDelete();
            $table->unsignedInteger('revision')->default(1)->after('quote_number');
            $table->foreignId('parent_quotation_id')->nullable()->after('revision')->constrained('quotations')->nullOnDelete();
            $table->string('workflow_status', 32)->default('draft')->after('status')->index(); // draft|pending_approval|approved|sent|accepted|rejected
            $table->foreignId('approved_by')->nullable()->after('workflow_status')->constrained('users')->nullOnDelete();
            $table->timestamp('approved_at')->nullable()->after('approved_by');
            $table->timestamp('sent_at')->nullable()->after('approved_at');
            $table->timestamp('accepted_at')->nullable()->after('sent_at');
            $table->string('idempotency_key')->nullable()->unique()->after('accepted_at');
            $table->foreignId('converted_order_id')->nullable()->after('idempotency_key')->constrained('orders')->nullOnDelete();
            $table->foreignId('created_by')->nullable()->after('converted_order_id')->constrained('users')->nullOnDelete();
            $table->text('notes')->nullable()->after('created_by');
            $table->json('meta')->nullable()->after('notes');
        });

        Schema::table('quotation_lines', function (Blueprint $table) {
            $table->string('description')->nullable()->after('product_variant_id');
            $table->string('pricing_source', 32)->default('manual')->after('line_total_amount_minor'); // manual|price_list|contract|catalog
        });

        Schema::table('invoices', function (Blueprint $table) {
            $table->foreignId('quotation_id')->nullable()->after('order_id')->constrained()->nullOnDelete();
            $table->string('receivable_ref')->nullable()->after('due_date');
        });

        Schema::create('pos_carts', function (Blueprint $table) {
            $table->id();
            $table->string('cart_ref')->unique();
            $table->foreignId('pos_shift_id')->constrained()->restrictOnDelete();
            $table->foreignId('cashier_id')->constrained('users')->restrictOnDelete();
            $table->string('status', 32)->default('open')->index(); // open|paid|void|returned
            $table->string('currency_code', 3)->default('BDT');
            $table->unsignedBigInteger('subtotal_amount_minor')->default(0);
            $table->unsignedBigInteger('discount_amount_minor')->default(0);
            $table->unsignedBigInteger('tax_amount_minor')->default(0);
            $table->unsignedBigInteger('total_amount_minor')->default(0);
            $table->boolean('is_offline_origin')->default(false);
            $table->string('offline_client_id')->nullable()->index();
            $table->timestamp('synced_at')->nullable();
            $table->timestamps();
        });

        Schema::create('pos_cart_lines', function (Blueprint $table) {
            $table->id();
            $table->foreignId('pos_cart_id')->constrained()->cascadeOnDelete();
            $table->foreignId('product_variant_id')->constrained()->restrictOnDelete();
            $table->string('sku');
            $table->string('name_snapshot');
            $table->unsignedInteger('quantity');
            $table->unsignedBigInteger('unit_price_amount_minor');
            $table->unsignedBigInteger('line_total_amount_minor');
            $table->timestamps();
        });

        Schema::table('pos_shifts', function (Blueprint $table) {
            $table->unsignedBigInteger('expected_cash_amount_minor')->nullable()->after('closing_cash_amount_minor');
            $table->unsignedBigInteger('counted_cash_amount_minor')->nullable()->after('expected_cash_amount_minor');
            $table->bigInteger('cash_variance_amount_minor')->nullable()->after('counted_cash_amount_minor');
            $table->text('reconciliation_notes')->nullable()->after('cash_variance_amount_minor');
            $table->json('meta')->nullable()->after('reconciliation_notes');
        });

        Schema::table('pos_sales', function (Blueprint $table) {
            $table->foreignId('pos_cart_id')->nullable()->after('pos_shift_id')->constrained()->nullOnDelete();
            $table->foreignId('cashier_id')->nullable()->after('pos_cart_id')->constrained('users')->nullOnDelete();
            $table->string('payment_method', 32)->default('cash')->after('total_amount_minor');
            $table->unsignedBigInteger('amount_tendered_minor')->nullable()->after('payment_method');
            $table->unsignedBigInteger('change_amount_minor')->nullable()->after('amount_tendered_minor');
            $table->string('receipt_number')->nullable()->unique()->after('change_amount_minor');
            $table->string('status', 32)->default('completed')->after('receipt_number'); // completed|returned|exchanged|void
            $table->boolean('is_offline_origin')->default(false)->after('status');
            $table->json('receipt_payload')->nullable()->after('is_offline_origin');
        });

        Schema::create('pos_returns', function (Blueprint $table) {
            $table->id();
            $table->string('return_ref')->unique();
            $table->foreignId('pos_sale_id')->constrained()->restrictOnDelete();
            $table->foreignId('pos_shift_id')->constrained()->restrictOnDelete();
            $table->foreignId('processed_by')->constrained('users')->restrictOnDelete();
            $table->string('type', 32); // return|exchange
            $table->unsignedBigInteger('refund_amount_minor')->default(0);
            $table->string('currency_code', 3)->default('BDT');
            $table->json('lines');
            $table->string('reason')->nullable();
            $table->timestamp('processed_at');
            $table->timestamps();
        });

        Schema::create('pos_offline_sync_logs', function (Blueprint $table) {
            $table->id();
            $table->string('client_event_id')->unique();
            $table->foreignId('pos_register_id')->nullable()->constrained()->nullOnDelete();
            $table->string('event_type', 64);
            $table->string('status', 32)->default('received'); // received|applied|rejected
            $table->string('rejection_reason')->nullable();
            $table->json('payload');
            $table->timestamp('received_at');
            $table->timestamp('processed_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pos_offline_sync_logs');
        Schema::dropIfExists('pos_returns');

        Schema::table('pos_sales', function (Blueprint $table) {
            $table->dropConstrainedForeignId('pos_cart_id');
            $table->dropConstrainedForeignId('cashier_id');
            $table->dropColumn([
                'payment_method', 'amount_tendered_minor', 'change_amount_minor',
                'receipt_number', 'status', 'is_offline_origin', 'receipt_payload',
            ]);
        });

        Schema::table('pos_shifts', function (Blueprint $table) {
            $table->dropColumn([
                'expected_cash_amount_minor', 'counted_cash_amount_minor',
                'cash_variance_amount_minor', 'reconciliation_notes', 'meta',
            ]);
        });

        Schema::dropIfExists('pos_cart_lines');
        Schema::dropIfExists('pos_carts');

        Schema::table('invoices', function (Blueprint $table) {
            $table->dropConstrainedForeignId('quotation_id');
            $table->dropColumn(['receivable_ref']);
        });

        Schema::table('quotation_lines', function (Blueprint $table) {
            $table->dropColumn(['description', 'pricing_source']);
        });

        Schema::table('quotations', function (Blueprint $table) {
            $table->dropConstrainedForeignId('company_id');
            $table->dropConstrainedForeignId('parent_quotation_id');
            $table->dropConstrainedForeignId('approved_by');
            $table->dropConstrainedForeignId('converted_order_id');
            $table->dropConstrainedForeignId('created_by');
            $table->dropColumn([
                'revision', 'workflow_status', 'approved_at', 'sent_at', 'accepted_at',
                'idempotency_key', 'notes', 'meta',
            ]);
        });

        Schema::table('rfqs', function (Blueprint $table) {
            $table->dropConstrainedForeignId('assigned_to');
            $table->dropColumn(['assigned_at', 'buyer_po_reference', 'priority']);
        });

        Schema::table('companies', function (Blueprint $table) {
            $table->dropConstrainedForeignId('default_price_list_id');
        });

        Schema::dropIfExists('corporate_contracts');
        Schema::dropIfExists('corporate_price_list_items');
        Schema::dropIfExists('corporate_price_lists');

        Schema::table('orders', function (Blueprint $table) {
            $table->dropConstrainedForeignId('company_id');
            $table->dropConstrainedForeignId('quotation_id');
            $table->dropColumn(['channel']);
        });

        Schema::table('companies', function (Blueprint $table) {
            $table->dropConstrainedForeignId('account_manager_id');
            $table->dropColumn([
                'currency_code', 'credit_limit_amount_minor', 'credit_used_amount_minor',
                'payment_terms_days', 'meta',
            ]);
        });
    }
};
