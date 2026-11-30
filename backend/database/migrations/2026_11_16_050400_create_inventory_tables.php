<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('warehouses', function (Blueprint $table) {
            $table->id();
            $table->string('code')->unique();
            $table->string('name');
            $table->string('status', 32)->default('active')->index(); // active|inactive
            $table->string('division')->nullable();
            $table->string('district')->nullable();
            $table->boolean('is_default')->default(false);
            $table->timestamps();
        });

        Schema::create('warehouse_bins', function (Blueprint $table) {
            $table->id();
            $table->foreignId('warehouse_id')->constrained()->cascadeOnDelete();
            $table->string('code');
            $table->string('name')->nullable();
            $table->string('status', 32)->default('active');
            $table->timestamps();
            $table->unique(['warehouse_id', 'code']);
        });

        // Authoritative on-hand / reserved quantities — nowhere else.
        Schema::create('inventory_balances', function (Blueprint $table) {
            $table->id();
            $table->foreignId('warehouse_id')->constrained()->restrictOnDelete();
            $table->foreignId('warehouse_bin_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('product_variant_id')->constrained()->restrictOnDelete();
            $table->integer('on_hand')->default(0);
            $table->integer('reserved')->default(0);
            $table->integer('incoming')->default(0);
            $table->timestamps();
            $table->unique(['warehouse_id', 'warehouse_bin_id', 'product_variant_id'], 'inventory_balance_location_variant_uq');
            $table->index(['product_variant_id', 'warehouse_id']);
        });

        Schema::create('inventory_reservations', function (Blueprint $table) {
            $table->id();
            $table->string('reservation_ref')->unique();
            $table->foreignId('inventory_balance_id')->constrained()->restrictOnDelete();
            $table->foreignId('product_variant_id')->constrained()->restrictOnDelete();
            $table->string('owner_type', 32); // cart|checkout|order
            $table->unsignedBigInteger('owner_id');
            $table->unsignedInteger('quantity');
            $table->string('status', 32)->default('active')->index(); // active|released|consumed|expired
            $table->timestamp('expires_at')->nullable()->index();
            $table->timestamps();
            $table->index(['owner_type', 'owner_id']);
        });

        // Append-only inventory ledger
        Schema::create('inventory_movements', function (Blueprint $table) {
            $table->id();
            $table->string('movement_ref')->unique();
            $table->foreignId('product_variant_id')->constrained()->restrictOnDelete();
            $table->foreignId('warehouse_id')->constrained()->restrictOnDelete();
            $table->foreignId('warehouse_bin_id')->nullable()->constrained()->nullOnDelete();
            $table->string('type', 32); // receive|ship|adjust|transfer_out|transfer_in|reserve|release|return
            $table->integer('quantity_delta'); // signed
            $table->integer('quantity_after')->nullable();
            $table->string('reason_code', 64)->nullable();
            $table->string('reference_type', 32)->nullable(); // order|po|transfer|adjustment
            $table->unsignedBigInteger('reference_id')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('occurred_at');
            $table->timestamps();
            $table->index(['product_variant_id', 'occurred_at']);
            $table->index(['reference_type', 'reference_id']);
        });

        Schema::create('stock_transfers', function (Blueprint $table) {
            $table->id();
            $table->string('transfer_number')->unique();
            $table->foreignId('from_warehouse_id')->constrained('warehouses')->restrictOnDelete();
            $table->foreignId('to_warehouse_id')->constrained('warehouses')->restrictOnDelete();
            $table->string('status', 32)->default('draft')->index(); // draft|in_transit|received|cancelled
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('shipped_at')->nullable();
            $table->timestamp('received_at')->nullable();
            $table->timestamps();
        });

        Schema::create('stock_transfer_lines', function (Blueprint $table) {
            $table->id();
            $table->foreignId('stock_transfer_id')->constrained()->cascadeOnDelete();
            $table->foreignId('product_variant_id')->constrained()->restrictOnDelete();
            $table->unsignedInteger('quantity_sent');
            $table->unsignedInteger('quantity_received')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('stock_transfer_lines');
        Schema::dropIfExists('stock_transfers');
        Schema::dropIfExists('inventory_movements');
        Schema::dropIfExists('inventory_reservations');
        Schema::dropIfExists('inventory_balances');
        Schema::dropIfExists('warehouse_bins');
        Schema::dropIfExists('warehouses');
    }
};
