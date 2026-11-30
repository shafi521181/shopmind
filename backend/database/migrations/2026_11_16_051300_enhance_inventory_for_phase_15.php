<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('inventory_balances', function (Blueprint $table) {
            $table->integer('damaged')->default(0)->after('reserved');
            $table->integer('quarantine')->default(0)->after('damaged');
            $table->integer('blocked')->default(0)->after('quarantine');
            $table->unsignedInteger('reorder_point')->nullable()->after('incoming');
            $table->unsignedInteger('reorder_quantity')->nullable()->after('reorder_point');
        });

        Schema::table('inventory_reservations', function (Blueprint $table) {
            $table->string('idempotency_key')->nullable()->after('reservation_ref');
            $table->timestamp('released_at')->nullable()->after('expires_at');
            $table->timestamp('consumed_at')->nullable()->after('released_at');
            $table->unique(['owner_type', 'owner_id', 'idempotency_key'], 'inv_res_owner_idempotency_uq');
        });

        Schema::table('inventory_movements', function (Blueprint $table) {
            $table->string('idempotency_key')->nullable()->unique()->after('movement_ref');
            $table->json('meta')->nullable()->after('reason_code');
        });

        Schema::table('stock_transfers', function (Blueprint $table) {
            $table->string('idempotency_key')->nullable()->unique()->after('transfer_number');
            $table->text('notes')->nullable()->after('status');
        });

        Schema::table('purchase_orders', function (Blueprint $table) {
            $table->string('idempotency_key')->nullable()->unique()->after('po_number');
            $table->timestamp('submitted_at')->nullable()->after('expected_at');
            $table->timestamp('cancelled_at')->nullable()->after('submitted_at');
        });

        Schema::table('goods_receipts', function (Blueprint $table) {
            $table->string('idempotency_key')->nullable()->unique()->after('receipt_number');
            $table->text('notes')->nullable()->after('status');
        });

        Schema::table('approval_requests', function (Blueprint $table) {
            $table->json('payload')->nullable()->after('status');
            $table->text('decision_note')->nullable()->after('decided_at');
        });

        Schema::create('inventory_adjustments', function (Blueprint $table) {
            $table->id();
            $table->string('adjustment_ref')->unique();
            $table->string('idempotency_key')->nullable()->unique();
            $table->foreignId('warehouse_id')->constrained()->restrictOnDelete();
            $table->foreignId('warehouse_bin_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('product_variant_id')->constrained()->restrictOnDelete();
            $table->string('classification', 32)->default('on_hand'); // on_hand|damaged|quarantine|blocked
            $table->integer('quantity_delta'); // signed
            $table->string('reason_code', 64);
            $table->text('notes')->nullable();
            $table->string('status', 32)->default('posted')->index(); // pending_approval|posted|rejected|cancelled
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('approved_at')->nullable();
            $table->foreignId('approval_request_id')->nullable()->constrained('approval_requests')->nullOnDelete();
            $table->timestamps();
            $table->index(['warehouse_id', 'product_variant_id']);
        });

        Schema::create('cycle_counts', function (Blueprint $table) {
            $table->id();
            $table->string('count_number')->unique();
            $table->foreignId('warehouse_id')->constrained()->restrictOnDelete();
            $table->string('status', 32)->default('draft')->index(); // draft|in_progress|pending_approval|posted|cancelled
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('posted_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('posted_at')->nullable();
            $table->timestamps();
        });

        Schema::create('cycle_count_lines', function (Blueprint $table) {
            $table->id();
            $table->foreignId('cycle_count_id')->constrained()->cascadeOnDelete();
            $table->foreignId('product_variant_id')->constrained()->restrictOnDelete();
            $table->foreignId('warehouse_bin_id')->nullable()->constrained()->nullOnDelete();
            $table->integer('system_quantity');
            $table->integer('counted_quantity');
            $table->integer('variance')->default(0);
            $table->string('status', 32)->default('open'); // open|adjusted|skipped
            $table->timestamps();
            $table->unique(['cycle_count_id', 'product_variant_id', 'warehouse_bin_id'], 'cycle_count_line_uq');
        });

        Schema::create('inventory_alerts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('warehouse_id')->constrained()->cascadeOnDelete();
            $table->foreignId('product_variant_id')->constrained()->cascadeOnDelete();
            $table->string('type', 32); // low_stock|out_of_stock|overstock
            $table->unsignedInteger('threshold')->nullable();
            $table->unsignedInteger('available_at_trigger');
            $table->string('status', 32)->default('open')->index(); // open|acknowledged|resolved
            $table->timestamp('triggered_at');
            $table->timestamp('resolved_at')->nullable();
            $table->timestamps();
            $table->index(['warehouse_id', 'product_variant_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('inventory_alerts');
        Schema::dropIfExists('cycle_count_lines');
        Schema::dropIfExists('cycle_counts');
        Schema::dropIfExists('inventory_adjustments');

        Schema::table('approval_requests', function (Blueprint $table) {
            $table->dropColumn(['payload', 'decision_note']);
        });

        Schema::table('goods_receipts', function (Blueprint $table) {
            $table->dropColumn(['idempotency_key', 'notes']);
        });

        Schema::table('purchase_orders', function (Blueprint $table) {
            $table->dropColumn(['idempotency_key', 'submitted_at', 'cancelled_at']);
        });

        Schema::table('stock_transfers', function (Blueprint $table) {
            $table->dropColumn(['idempotency_key', 'notes']);
        });

        Schema::table('inventory_movements', function (Blueprint $table) {
            $table->dropColumn(['idempotency_key', 'meta']);
        });

        Schema::table('inventory_reservations', function (Blueprint $table) {
            $table->dropUnique('inv_res_owner_idempotency_uq');
            $table->dropColumn(['idempotency_key', 'released_at', 'consumed_at']);
        });

        Schema::table('inventory_balances', function (Blueprint $table) {
            $table->dropColumn(['damaged', 'quarantine', 'blocked', 'reorder_point', 'reorder_quantity']);
        });
    }
};
