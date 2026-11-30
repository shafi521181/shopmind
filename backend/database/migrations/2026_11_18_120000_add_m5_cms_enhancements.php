<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Checkpoint M5 additive CMS enhancements:
 * - Multi-locale unique (slug, locale) on cms_pages and cms_articles
 * - og_image_path on cms_pages and cms_articles
 * - Draft/publish snapshot workflow on cms_global_sections
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('cms_pages', function (Blueprint $table): void {
            $table->string('og_image_path', 512)->nullable()->after('canonical_url');
            $table->dropUnique('cms_pages_slug_unique');
            $table->unique(['slug', 'locale'], 'cms_pages_slug_locale_unique');
        });

        Schema::table('cms_articles', function (Blueprint $table): void {
            $table->string('og_image_path', 512)->nullable()->after('canonical_url');
            $table->dropUnique('cms_articles_slug_unique');
            $table->unique(['slug', 'locale'], 'cms_articles_slug_locale_unique');
        });

        Schema::table('cms_global_sections', function (Blueprint $table): void {
            $table->string('status', 32)->default('draft')->after('is_enabled')->index();
            $table->json('published_content')->nullable()->after('visibility');
            $table->json('published_layout')->nullable()->after('published_content');
            $table->json('published_style')->nullable()->after('published_layout');
            $table->json('published_data_source')->nullable()->after('published_style');
            $table->json('published_visibility')->nullable()->after('published_data_source');
            $table->string('published_layout_variant', 64)->nullable()->after('published_visibility');
            $table->timestamp('published_at')->nullable()->after('published_layout_variant');
            $table->foreignId('published_by')->nullable()->after('published_at')->constrained('users')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('cms_global_sections', function (Blueprint $table): void {
            $table->dropForeign(['published_by']);
            $table->dropColumn([
                'status',
                'published_content',
                'published_layout',
                'published_style',
                'published_data_source',
                'published_visibility',
                'published_layout_variant',
                'published_at',
                'published_by',
            ]);
        });

        Schema::table('cms_articles', function (Blueprint $table): void {
            $table->dropUnique('cms_articles_slug_locale_unique');
            $table->unique('slug', 'cms_articles_slug_unique');
            $table->dropColumn('og_image_path');
        });

        Schema::table('cms_pages', function (Blueprint $table): void {
            $table->dropUnique('cms_pages_slug_locale_unique');
            $table->unique('slug', 'cms_pages_slug_unique');
            $table->dropColumn('og_image_path');
        });
    }
};
