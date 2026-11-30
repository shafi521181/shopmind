<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * F1.2 — attribute value management.
 * Translations live on the same row (one stable ID per value across locales);
 * `is_active` lets referenced values be retired without deleting them.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('attribute_options', function (Blueprint $table): void {
            if (! Schema::hasColumn('attribute_options', 'label_translations')) {
                $table->json('label_translations')->nullable()->after('label');
            }
            if (! Schema::hasColumn('attribute_options', 'is_active')) {
                $table->boolean('is_active')->default(true)->after('sort_order');
            }
        });

        Schema::table('attributes', function (Blueprint $table): void {
            if (! Schema::hasColumn('attributes', 'name_translations')) {
                $table->json('name_translations')->nullable()->after('name');
            }
        });
    }

    public function down(): void
    {
        Schema::table('attribute_options', function (Blueprint $table): void {
            foreach (['label_translations', 'is_active'] as $column) {
                if (Schema::hasColumn('attribute_options', $column)) {
                    $table->dropColumn($column);
                }
            }
        });

        Schema::table('attributes', function (Blueprint $table): void {
            if (Schema::hasColumn('attributes', 'name_translations')) {
                $table->dropColumn('name_translations');
            }
        });
    }
};
