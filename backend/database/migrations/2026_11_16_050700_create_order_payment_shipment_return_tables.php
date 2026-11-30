<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('orders', function (Blueprint $table) {
            $table->id();
            $table->string('order_number')->unique(); // immutable public reference
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('checkout_session_id')->nullable()->constrained()->nullOnDelete();
            $table->string('guest_email')->nullable()->index();
            $table->string('status', 32)->index(); // placed|paid|fulfilling|shipped|delivered|cancelled|returned
            $table->string('payment_status', 32)->index(); // pending|authorized|paid|failed|refunded|partially_refunded
            $table->string('fulfillment_status', 32)->index(); // unfulfilled|partial|fulfilled|cancelled
            $table->string('currency_code', 3)->default('BDT');
            $table->unsignedBigInteger('subtotal_amount_minor');
            $table->unsignedBigInteger('shipping_amount_minor')->default(0);
            $table->unsignedBigInteger('discount_amount_minor')->default(0);
            $table->unsignedBigInteger('tax_amount_minor')->default(0);
            $table->unsignedBigInteger('total_amount_minor');
            $table->json('shipping_address_snapshot');
            $table->json('billing_address_snapshot')->nullable();
            $table->string('shipping_method_code', 64)->nullable();
            $table->string('payment_method_code', 64)->nullable();
            $table->string('customer_note')->nullable();
            $table->timestamp('placed_at');
            $table->timestamps();
            $table->index(['user_id', 'placed_at']);
        });

        Schema::create('order_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained()->cascadeOnDelete();
            $table->foreignId('product_variant_id')->constrained()->restrictOnDelete();
            $table->string('sku');
            $table->string('name_snapshot');
            $table->unsignedInteger('quantity');
            $table->unsignedBigInteger('unit_price_amount_minor');
            $table->unsignedBigInteger('line_total_amount_minor');
            $table->string('currency_code', 3)->default('BDT');
            $table->timestamps();
            $table->index(['order_id', 'product_variant_id']);
        });

        Schema::create('order_status_histories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained()->cascadeOnDelete();
            $table->string('field', 32); // status|payment_status|fulfillment_status
            $table->string('from_value', 32)->nullable();
            $table->string('to_value', 32);
            $table->string('note')->nullable();
            $table->foreignId('changed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('changed_at');
            $table->timestamps();
            $table->index(['order_id', 'changed_at']);
        });

        Schema::create('payment_attempts', function (Blueprint $table) {
            $table->id();
            $table->string('attempt_ref')->unique();
            $table->string('idempotency_key')->unique();
            $table->foreignId('order_id')->constrained()->restrictOnDelete();
            $table->string('provider', 64); // cod|sslcommerz|bkash|stripe
            $table->string('method_code', 64);
            $table->string('status', 32)->index(); // initiated|requires_action|succeeded|failed|cancelled
            $table->string('currency_code', 3)->default('BDT');
            $table->unsignedBigInteger('amount_minor');
            $table->json('provider_payload')->nullable();
            $table->timestamp('attempted_at');
            $table->timestamps();
        });

        Schema::create('payment_transactions', function (Blueprint $table) {
            $table->id();
            $table->string('transaction_ref')->unique();
            $table->foreignId('payment_attempt_id')->constrained()->restrictOnDelete();
            $table->foreignId('order_id')->constrained()->restrictOnDelete();
            $table->string('type', 32); // capture|authorize|refund|void
            $table->string('status', 32); // posted|failed
            $table->string('currency_code', 3)->default('BDT');
            $table->bigInteger('amount_minor'); // signed for refunds
            $table->string('provider_txn_id')->nullable()->index();
            $table->timestamp('posted_at');
            $table->timestamps();
        });

        Schema::create('payment_settlements', function (Blueprint $table) {
            $table->id();
            $table->string('settlement_ref')->unique();
            $table->string('provider', 64);
            $table->string('currency_code', 3)->default('BDT');
            $table->bigInteger('gross_amount_minor');
            $table->bigInteger('fee_amount_minor')->default(0);
            $table->bigInteger('net_amount_minor');
            $table->date('settlement_date');
            $table->string('status', 32)->default('posted');
            $table->timestamps();
        });

        Schema::create('shipments', function (Blueprint $table) {
            $table->id();
            $table->string('shipment_number')->unique();
            $table->foreignId('order_id')->constrained()->restrictOnDelete();
            $table->string('status', 32)->index(); // pending|picked|packed|shipped|in_transit|delivered|failed|returned
            $table->string('carrier_code', 64)->nullable();
            $table->string('tracking_number')->nullable()->index();
            $table->string('tracking_url')->nullable();
            $table->timestamp('shipped_at')->nullable();
            $table->timestamp('delivered_at')->nullable();
            $table->timestamps();
        });

        Schema::create('shipment_packages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('shipment_id')->constrained()->cascadeOnDelete();
            $table->string('package_code');
            $table->unsignedInteger('weight_grams')->nullable();
            $table->timestamps();
            $table->unique(['shipment_id', 'package_code']);
        });

        Schema::create('shipment_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('shipment_id')->constrained()->cascadeOnDelete();
            $table->foreignId('shipment_package_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('order_item_id')->constrained()->restrictOnDelete();
            $table->unsignedInteger('quantity');
            $table->timestamps();
        });

        Schema::create('tracking_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('shipment_id')->constrained()->cascadeOnDelete();
            $table->string('status_code', 64);
            $table->string('description');
            $table->string('location')->nullable();
            $table->timestamp('occurred_at');
            $table->timestamps();
            $table->index(['shipment_id', 'occurred_at']);
        });

        Schema::create('returns', function (Blueprint $table) {
            $table->id();
            $table->string('return_number')->unique();
            $table->foreignId('order_id')->constrained()->restrictOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('status', 32)->index(); // requested|approved|received|inspected|refunded|rejected|cancelled
            $table->string('reason_code', 64)->nullable();
            $table->text('customer_note')->nullable();
            $table->timestamp('requested_at');
            $table->timestamps();
        });

        Schema::create('return_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('return_id')->constrained('returns')->cascadeOnDelete();
            $table->foreignId('order_item_id')->constrained()->restrictOnDelete();
            $table->unsignedInteger('quantity');
            $table->string('condition_code', 64)->nullable();
            $table->timestamps();
        });

        Schema::create('return_inspections', function (Blueprint $table) {
            $table->id();
            $table->foreignId('return_id')->constrained('returns')->cascadeOnDelete();
            $table->foreignId('return_item_id')->nullable()->constrained()->nullOnDelete();
            $table->string('result', 32); // pass|fail|partial
            $table->text('notes')->nullable();
            $table->foreignId('inspected_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('inspected_at');
            $table->timestamps();
        });

        Schema::create('refunds', function (Blueprint $table) {
            $table->id();
            $table->string('refund_ref')->unique();
            $table->foreignId('order_id')->constrained()->restrictOnDelete();
            $table->foreignId('return_id')->nullable()->constrained('returns')->nullOnDelete();
            $table->foreignId('payment_transaction_id')->nullable()->constrained()->nullOnDelete();
            $table->string('status', 32)->index(); // pending|posted|failed
            $table->string('currency_code', 3)->default('BDT');
            $table->unsignedBigInteger('amount_minor');
            $table->timestamp('posted_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('refunds');
        Schema::dropIfExists('return_inspections');
        Schema::dropIfExists('return_items');
        Schema::dropIfExists('returns');
        Schema::dropIfExists('tracking_events');
        Schema::dropIfExists('shipment_items');
        Schema::dropIfExists('shipment_packages');
        Schema::dropIfExists('shipments');
        Schema::dropIfExists('payment_settlements');
        Schema::dropIfExists('payment_transactions');
        Schema::dropIfExists('payment_attempts');
        Schema::dropIfExists('order_status_histories');
        Schema::dropIfExists('order_items');
        Schema::dropIfExists('orders');
    }
};
