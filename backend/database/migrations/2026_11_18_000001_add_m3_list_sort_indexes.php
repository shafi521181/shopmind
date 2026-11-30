<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Additive indexes matching M3 staff list default sort keys.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('products', function (Blueprint $table): void {
            $table->index(['updated_at', 'id'], 'products_updated_at_id_index');
        });

        Schema::table('orders', function (Blueprint $table): void {
            $table->index(['placed_at', 'id'], 'orders_placed_at_id_index');
        });

        Schema::table('users', function (Blueprint $table): void {
            $table->index(['type', 'created_at'], 'users_type_created_at_index');
        });

        Schema::table('cms_pages', function (Blueprint $table): void {
            $table->index(['updated_at', 'id'], 'cms_pages_updated_at_id_index');
        });
    }

    public function down(): void
    {
        Schema::table('products', function (Blueprint $table): void {
            $table->dropIndex('products_updated_at_id_index');
        });

        Schema::table('orders', function (Blueprint $table): void {
            $table->dropIndex('orders_placed_at_id_index');
        });

        Schema::table('users', function (Blueprint $table): void {
            $table->dropIndex('users_type_created_at_index');
        });

        Schema::table('cms_pages', function (Blueprint $table): void {
            $table->dropIndex('cms_pages_updated_at_id_index');
        });
    }
};
