<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Staff product lists filter soft-deletes and sort by updated_at.
 * At 50k rows the unindexed count scanned the whole products table.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('products', function (Blueprint $table): void {
            $table->index(['deleted_at', 'updated_at', 'id'], 'products_deleted_updated_id_index');
        });
    }

    public function down(): void
    {
        Schema::table('products', function (Blueprint $table): void {
            $table->dropIndex('products_deleted_updated_id_index');
        });
    }
};
