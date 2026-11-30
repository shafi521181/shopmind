<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('carts', function (Blueprint $table) {
            $table->foreignId('warehouse_id')->nullable()->after('user_id')->constrained()->nullOnDelete();
            $table->string('coupon_code')->nullable()->after('currency_code');
            $table->timestamp('expires_at')->nullable()->index()->after('status');
        });

        Schema::table('checkout_sessions', function (Blueprint $table) {
            $table->string('coupon_code')->nullable()->after('payment_method_code');
            $table->json('shipping_address_snapshot')->nullable()->after('shipping_address_id');
            $table->json('billing_address_snapshot')->nullable()->after('shipping_address_snapshot');
            $table->foreignId('order_id')->nullable()->after('cart_id')->constrained('orders')->nullOnDelete();
            $table->string('failure_code', 64)->nullable()->after('status');
            $table->text('failure_message')->nullable()->after('failure_code');
        });

        Schema::table('orders', function (Blueprint $table) {
            $table->foreignId('warehouse_id')->nullable()->after('checkout_session_id')->constrained()->nullOnDelete();
            $table->string('shipping_status', 32)->default('pending')->index()->after('fulfillment_status');
            $table->string('coupon_code')->nullable()->after('payment_method_code');
            $table->timestamp('cancelled_at')->nullable()->after('placed_at');
            $table->string('cancellation_reason', 128)->nullable()->after('cancelled_at');
            $table->string('idempotency_key')->nullable()->unique()->after('order_number');
        });

        Schema::table('order_items', function (Blueprint $table) {
            $table->unsignedInteger('quantity_allocated')->default(0)->after('quantity');
            $table->unsignedInteger('quantity_shipped')->default(0)->after('quantity_allocated');
            $table->unsignedInteger('quantity_cancelled')->default(0)->after('quantity_shipped');
            $table->foreignId('inventory_reservation_id')->nullable()->after('product_variant_id')->constrained('inventory_reservations')->nullOnDelete();
        });

        Schema::create('fulfillment_allocations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained()->cascadeOnDelete();
            $table->foreignId('order_item_id')->constrained()->cascadeOnDelete();
            $table->foreignId('warehouse_id')->constrained()->restrictOnDelete();
            $table->foreignId('product_variant_id')->constrained()->restrictOnDelete();
            $table->foreignId('inventory_reservation_id')->nullable()->constrained()->nullOnDelete();
            $table->unsignedInteger('quantity');
            $table->string('status', 32)->default('allocated')->index(); // allocated|released|fulfilled|exception
            $table->timestamps();
            $table->index(['order_id', 'status']);
        });

        Schema::create('pick_tasks', function (Blueprint $table) {
            $table->id();
            $table->string('task_number')->unique();
            $table->foreignId('order_id')->constrained()->restrictOnDelete();
            $table->foreignId('warehouse_id')->constrained()->restrictOnDelete();
            $table->string('status', 32)->default('open')->index(); // open|in_progress|completed|cancelled|exception
            $table->foreignId('assigned_to')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('started_at')->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->timestamps();
        });

        Schema::create('pick_task_lines', function (Blueprint $table) {
            $table->id();
            $table->foreignId('pick_task_id')->constrained()->cascadeOnDelete();
            $table->foreignId('order_item_id')->constrained()->restrictOnDelete();
            $table->foreignId('product_variant_id')->constrained()->restrictOnDelete();
            $table->foreignId('warehouse_bin_id')->nullable()->constrained()->nullOnDelete();
            $table->unsignedInteger('quantity_requested');
            $table->unsignedInteger('quantity_picked')->default(0);
            $table->string('status', 32)->default('open'); // open|picked|short|cancelled
            $table->timestamps();
        });

        Schema::table('shipments', function (Blueprint $table) {
            $table->foreignId('warehouse_id')->nullable()->after('order_id')->constrained()->nullOnDelete();
            $table->foreignId('pick_task_id')->nullable()->after('warehouse_id')->constrained()->nullOnDelete();
            $table->timestamp('packed_at')->nullable()->after('status');
            $table->timestamp('dispatched_at')->nullable()->after('packed_at');
            $table->string('exception_code', 64)->nullable()->after('tracking_url');
            $table->text('exception_note')->nullable()->after('exception_code');
        });

        Schema::table('coupons', function (Blueprint $table) {
            $table->string('discount_type', 32)->default('percent_off')->after('status'); // percent_off|fixed_off
            $table->unsignedInteger('discount_value')->default(0)->after('discount_type'); // percent or minor units
            $table->unsignedBigInteger('min_subtotal_amount_minor')->nullable()->after('discount_value');
            $table->unsignedBigInteger('max_discount_amount_minor')->nullable()->after('min_subtotal_amount_minor');
        });
    }

    public function down(): void
    {
        Schema::table('shipments', function (Blueprint $table) {
            $table->dropConstrainedForeignId('warehouse_id');
            $table->dropConstrainedForeignId('pick_task_id');
            $table->dropColumn(['packed_at', 'dispatched_at', 'exception_code', 'exception_note']);
        });

        Schema::dropIfExists('pick_task_lines');
        Schema::dropIfExists('pick_tasks');
        Schema::dropIfExists('fulfillment_allocations');

        Schema::table('order_items', function (Blueprint $table) {
            $table->dropConstrainedForeignId('inventory_reservation_id');
            $table->dropColumn(['quantity_allocated', 'quantity_shipped', 'quantity_cancelled']);
        });

        Schema::table('orders', function (Blueprint $table) {
            $table->dropConstrainedForeignId('warehouse_id');
            $table->dropColumn([
                'shipping_status', 'coupon_code', 'cancelled_at',
                'cancellation_reason', 'idempotency_key',
            ]);
        });

        Schema::table('checkout_sessions', function (Blueprint $table) {
            $table->dropConstrainedForeignId('order_id');
            $table->dropColumn([
                'coupon_code', 'shipping_address_snapshot', 'billing_address_snapshot',
                'failure_code', 'failure_message',
            ]);
        });

        Schema::table('carts', function (Blueprint $table) {
            $table->dropConstrainedForeignId('warehouse_id');
            $table->dropColumn(['coupon_code', 'expires_at']);
        });

        Schema::table('coupons', function (Blueprint $table) {
            $table->dropColumn([
                'discount_type', 'discount_value',
                'min_subtotal_amount_minor', 'max_discount_amount_minor',
            ]);
        });
    }
};
