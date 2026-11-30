<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Checkpoint M6 additive migrations for Enterprise Commerce Operations.
 * Never alters existing order snapshots, payments, or inventory history destructively.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('order_notes', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
            $table->foreignId('author_id')->nullable()->constrained('users')->nullOnDelete();
            $table->text('note');
            $table->timestamps();

            $table->index(['order_id', 'created_at']);
        });

        Schema::create('customer_notes', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('author_id')->nullable()->constrained('users')->nullOnDelete();
            $table->text('note');
            $table->boolean('is_pinned')->default(false);
            $table->timestamps();

            $table->index(['user_id', 'created_at']);
        });

        Schema::table('categories', function (Blueprint $table): void {
            $table->string('seo_title', 255)->nullable()->after('description');
            $table->string('seo_description', 512)->nullable()->after('seo_title');
            $table->string('seo_keywords', 512)->nullable()->after('seo_description');
        });

        Schema::table('brands', function (Blueprint $table): void {
            $table->string('website_url', 512)->nullable()->after('logo_path');
            $table->string('seo_title', 255)->nullable()->after('website_url');
            $table->string('seo_description', 512)->nullable()->after('seo_title');
            $table->string('seo_keywords', 512)->nullable()->after('seo_description');
        });

        Schema::create('attribute_groups', function (Blueprint $table): void {
            $table->id();
            $table->string('code', 64)->unique();
            $table->string('name', 120);
            $table->unsignedInteger('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::table('attributes', function (Blueprint $table): void {
            $table->foreignId('attribute_group_id')->nullable()->after('id')->constrained('attribute_groups')->nullOnDelete();
            $table->string('input_type', 32)->nullable()->after('type');
            $table->unsignedInteger('sort_order')->default(0)->after('is_variant_axis');
            $table->boolean('is_active')->default(true)->after('sort_order');
        });

        Schema::table('warehouses', function (Blueprint $table): void {
            $table->string('address', 512)->nullable()->after('district');
            $table->string('phone', 32)->nullable()->after('address');
        });

        Schema::table('suppliers', function (Blueprint $table): void {
            $table->string('contact_name', 120)->nullable()->after('name');
            $table->string('address', 512)->nullable()->after('phone');
            $table->string('payment_terms', 64)->nullable()->after('currency_code');
            $table->text('internal_notes')->nullable()->after('payment_terms');
        });

        Schema::create('product_supplier', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('supplier_id')->constrained('suppliers')->cascadeOnDelete();
            $table->foreignId('product_variant_id')->constrained('product_variants')->cascadeOnDelete();
            $table->string('supplier_sku', 64)->nullable();
            $table->unsignedBigInteger('unit_cost_amount_minor')->nullable();
            $table->unsignedSmallInteger('lead_time_days')->nullable();
            $table->boolean('is_preferred')->default(false);
            $table->timestamps();

            $table->unique(['supplier_id', 'product_variant_id'], 'product_supplier_unique');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('product_supplier');

        Schema::table('suppliers', function (Blueprint $table): void {
            $table->dropColumn(['contact_name', 'address', 'payment_terms', 'internal_notes']);
        });

        Schema::table('warehouses', function (Blueprint $table): void {
            $table->dropColumn(['address', 'phone']);
        });

        Schema::table('attributes', function (Blueprint $table): void {
            $table->dropForeign(['attribute_group_id']);
            $table->dropColumn(['attribute_group_id', 'input_type', 'sort_order', 'is_active']);
        });

        Schema::dropIfExists('attribute_groups');

        Schema::table('brands', function (Blueprint $table): void {
            $table->dropColumn(['website_url', 'seo_title', 'seo_description', 'seo_keywords']);
        });

        Schema::table('categories', function (Blueprint $table): void {
            $table->dropColumn(['seo_title', 'seo_description', 'seo_keywords']);
        });

        Schema::dropIfExists('customer_notes');
        Schema::dropIfExists('order_notes');
    }
};
