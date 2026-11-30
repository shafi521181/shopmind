<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Additive PIM fields for Checkpoint M4 — no destructive changes.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('products', function (Blueprint $table): void {
            $table->string('product_type', 32)->default('simple')->after('status');
            $table->string('visibility', 32)->default('catalog')->after('product_type');
            $table->string('tax_class', 64)->nullable()->after('currency_code');
            $table->string('shipping_class', 64)->nullable()->after('tax_class');
            $table->unsignedInteger('package_weight_grams')->nullable()->after('shipping_class');
            $table->unsignedInteger('length_mm')->nullable()->after('package_weight_grams');
            $table->unsignedInteger('width_mm')->nullable()->after('length_mm');
            $table->unsignedInteger('height_mm')->nullable()->after('width_mm');
            $table->boolean('is_fragile')->default(false)->after('height_mm');
            $table->unsignedSmallInteger('warranty_months')->nullable()->after('is_fragile');
            $table->string('warranty_text', 512)->nullable()->after('warranty_months');
            $table->string('canonical_url', 512)->nullable()->after('seo_keywords');
            $table->string('og_image_path', 512)->nullable()->after('canonical_url');
            $table->boolean('search_visibility')->default(true)->after('og_image_path');
            $table->text('ai_description_draft')->nullable()->after('search_visibility');
            $table->text('ai_seo_draft')->nullable()->after('ai_description_draft');
            $table->string('ai_content_status', 32)->default('none')->after('ai_seo_draft');
            $table->boolean('ai_recommendation_eligible')->default(true)->after('ai_content_status');
            $table->unsignedInteger('low_stock_threshold')->nullable()->after('ai_recommendation_eligible');
        });

        Schema::table('product_variants', function (Blueprint $table): void {
            $table->timestamp('sale_starts_at')->nullable()->after('compare_at_amount_minor');
            $table->timestamp('sale_ends_at')->nullable()->after('sale_starts_at');
            $table->unsignedInteger('length_mm')->nullable()->after('weight_grams');
            $table->unsignedInteger('width_mm')->nullable()->after('length_mm');
            $table->unsignedInteger('height_mm')->nullable()->after('width_mm');
            $table->unsignedInteger('package_weight_grams')->nullable()->after('height_mm');
        });

        Schema::create('product_relations', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('product_id')->constrained('products')->cascadeOnDelete();
            $table->foreignId('related_product_id')->constrained('products')->cascadeOnDelete();
            $table->string('relation_type', 32); // related|upsell|cross_sell
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();

            $table->unique(['product_id', 'related_product_id', 'relation_type'], 'product_relations_unique');
            $table->index(['product_id', 'relation_type'], 'product_relations_product_type_index');
        });

        Schema::create('category_product', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('product_id')->constrained('products')->cascadeOnDelete();
            $table->foreignId('category_id')->constrained('categories')->cascadeOnDelete();
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();

            $table->unique(['product_id', 'category_id'], 'category_product_unique');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('category_product');
        Schema::dropIfExists('product_relations');

        Schema::table('product_variants', function (Blueprint $table): void {
            $table->dropColumn([
                'sale_starts_at',
                'sale_ends_at',
                'length_mm',
                'width_mm',
                'height_mm',
                'package_weight_grams',
            ]);
        });

        Schema::table('products', function (Blueprint $table): void {
            $table->dropColumn([
                'product_type',
                'visibility',
                'tax_class',
                'shipping_class',
                'package_weight_grams',
                'length_mm',
                'width_mm',
                'height_mm',
                'is_fragile',
                'warranty_months',
                'warranty_text',
                'canonical_url',
                'og_image_path',
                'search_visibility',
                'ai_description_draft',
                'ai_seo_draft',
                'ai_content_status',
                'ai_recommendation_eligible',
                'low_stock_threshold',
            ]);
        });
    }
};
