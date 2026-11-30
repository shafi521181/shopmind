<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('pos_carts', function (Blueprint $table) {
            if (! Schema::hasColumn('pos_carts', 'customer_user_id')) {
                $table->foreignId('customer_user_id')->nullable()->after('cashier_id')->constrained('users')->nullOnDelete();
            }
            if (! Schema::hasColumn('pos_carts', 'coupon_code')) {
                $table->string('coupon_code', 64)->nullable()->after('currency_code');
            }
            if (! Schema::hasColumn('pos_carts', 'manual_discount_type')) {
                // fixed = minor units, percent = basis points
                $table->string('manual_discount_type', 16)->nullable()->after('coupon_code');
                $table->unsignedInteger('manual_discount_value')->nullable()->after('manual_discount_type');
                $table->string('manual_discount_reason', 255)->nullable()->after('manual_discount_value');
                $table->foreignId('manual_discount_by')->nullable()->after('manual_discount_reason')->constrained('users')->nullOnDelete();
            }
            if (! Schema::hasColumn('pos_carts', 'coupon_discount_amount_minor')) {
                $table->unsignedBigInteger('coupon_discount_amount_minor')->default(0)->after('discount_amount_minor');
                $table->unsignedBigInteger('campaign_discount_amount_minor')->default(0)->after('coupon_discount_amount_minor');
                $table->unsignedBigInteger('manual_discount_amount_minor')->default(0)->after('campaign_discount_amount_minor');
            }
            if (! Schema::hasColumn('pos_carts', 'held_at')) {
                $table->timestamp('held_at')->nullable()->after('status');
                $table->string('hold_label', 80)->nullable()->after('held_at');
                $table->foreignId('pos_register_id')->nullable()->after('pos_shift_id')->constrained('pos_registers')->nullOnDelete();
            }
        });

        Schema::table('pos_sales', function (Blueprint $table) {
            if (! Schema::hasColumn('pos_sales', 'customer_user_id')) {
                $table->foreignId('customer_user_id')->nullable()->after('cashier_id')->constrained('users')->nullOnDelete();
            }
            if (! Schema::hasColumn('pos_sales', 'refunded_amount_minor')) {
                $table->unsignedBigInteger('refunded_amount_minor')->default(0)->after('change_amount_minor');
            }
        });

        Schema::table('pos_returns', function (Blueprint $table) {
            if (! Schema::hasColumn('pos_returns', 'refund_method')) {
                $table->string('refund_method', 32)->nullable()->after('refund_amount_minor');
            }
        });
    }

    public function down(): void
    {
        Schema::table('pos_returns', function (Blueprint $table) {
            if (Schema::hasColumn('pos_returns', 'refund_method')) {
                $table->dropColumn('refund_method');
            }
        });
        Schema::table('pos_sales', function (Blueprint $table) {
            if (Schema::hasColumn('pos_sales', 'customer_user_id')) {
                $table->dropConstrainedForeignId('customer_user_id');
            }
            if (Schema::hasColumn('pos_sales', 'refunded_amount_minor')) {
                $table->dropColumn('refunded_amount_minor');
            }
        });
        Schema::table('pos_carts', function (Blueprint $table) {
            foreach (['customer_user_id', 'manual_discount_by', 'pos_register_id'] as $fk) {
                if (Schema::hasColumn('pos_carts', $fk)) {
                    $table->dropConstrainedForeignId($fk);
                }
            }
            $cols = array_filter([
                'coupon_code', 'manual_discount_type', 'manual_discount_value', 'manual_discount_reason',
                'coupon_discount_amount_minor', 'campaign_discount_amount_minor', 'manual_discount_amount_minor',
                'held_at', 'hold_label',
            ], fn ($c) => Schema::hasColumn('pos_carts', $c));
            if ($cols !== []) {
                $table->dropColumn($cols);
            }
        });
    }
};
