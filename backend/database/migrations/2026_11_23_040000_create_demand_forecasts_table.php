<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('demand_forecasts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')->constrained()->cascadeOnDelete();
            $table->foreignId('product_variant_id')->constrained()->cascadeOnDelete();
            $table->foreignId('warehouse_id')->nullable()->constrained()->nullOnDelete();
            $table->unsignedSmallInteger('horizon_days');
            $table->string('method', 64);
            $table->unsignedSmallInteger('input_window_days');
            $table->date('input_window_start');
            $table->date('input_window_end');
            $table->unsignedInteger('eligible_units')->default(0);
            $table->unsignedInteger('selling_days_with_demand')->default(0);
            $table->decimal('avg_daily_demand', 12, 4)->default(0);
            $table->unsignedInteger('estimated_demand')->default(0);
            $table->unsignedInteger('available_stock')->default(0);
            $table->unsignedInteger('reserved_stock')->default(0);
            $table->unsignedInteger('incoming_stock')->default(0);
            $table->decimal('coverage_days', 12, 2)->nullable();
            $table->string('stockout_risk', 16)->index(); // low|medium|high|unknown
            $table->unsignedInteger('suggested_reorder_qty')->default(0);
            $table->unsignedSmallInteger('lead_time_days')->default(0);
            $table->string('data_quality', 32); // ok|sparse|new|zero
            $table->string('uncertainty_label', 191);
            $table->string('accuracy_status', 32)->default('not_backtested');
            $table->decimal('accuracy_mape', 8, 4)->nullable();
            $table->boolean('advisory_only')->default(true);
            $table->string('source_content_hash', 64)->index();
            $table->timestamp('generated_at')->nullable();
            $table->timestamps();

            $table->unique(
                ['product_variant_id', 'warehouse_id', 'horizon_days'],
                'demand_forecasts_variant_wh_horizon_unique'
            );
            $table->index(['product_id', 'stockout_risk']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('demand_forecasts');
    }
};
