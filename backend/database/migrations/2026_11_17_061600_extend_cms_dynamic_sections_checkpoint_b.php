<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Checkpoint B — additive CMS schema for dynamic sections, publishing foundation,
 * global sections, media/nav/forms stubs. Compatible with Phase 20 CMS rows.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('cms_pages', function (Blueprint $table) {
            $table->timestamp('scheduled_publish_at')->nullable()->after('published_at')->index();
            $table->timestamp('archived_at')->nullable()->after('scheduled_publish_at');
            $table->foreignId('created_by')->nullable()->after('published_by')->constrained('users')->nullOnDelete();
            $table->foreignId('updated_by')->nullable()->after('created_by')->constrained('users')->nullOnDelete();
            $table->unsignedInteger('lock_version')->default(1)->after('meta');
            $table->json('published_snapshot')->nullable()->after('lock_version');
        });

        Schema::table('cms_sections', function (Blueprint $table) {
            $table->unsignedSmallInteger('schema_version')->default(1)->after('type');
            $table->string('layout_variant', 64)->nullable()->after('schema_version');
            $table->boolean('is_enabled')->default(true)->after('is_homepage')->index();
            $table->json('visibility')->nullable()->after('is_enabled'); // {desktop:bool,mobile:bool} or schedule
            $table->json('layout')->nullable()->after('visibility');
            $table->json('style')->nullable()->after('layout');
            $table->json('data_source')->nullable()->after('style');
            $table->unsignedBigInteger('global_section_id')->nullable()->after('data_source')->index();
            $table->foreignId('created_by')->nullable()->after('global_section_id')->constrained('users')->nullOnDelete();
            $table->foreignId('updated_by')->nullable()->after('created_by')->constrained('users')->nullOnDelete();
        });

        Schema::table('cms_articles', function (Blueprint $table) {
            $table->timestamp('scheduled_publish_at')->nullable()->after('published_at')->index();
            $table->timestamp('archived_at')->nullable()->after('scheduled_publish_at');
            $table->foreignId('created_by')->nullable()->after('authored_by')->constrained('users')->nullOnDelete();
            $table->foreignId('updated_by')->nullable()->after('created_by')->constrained('users')->nullOnDelete();
            $table->unsignedInteger('lock_version')->default(1)->after('media_refs');
        });

        Schema::table('cms_revisions', function (Blueprint $table) {
            $table->string('label')->nullable()->after('version');
            $table->string('change_summary')->nullable()->after('label');
            $table->boolean('includes_sections')->default(false)->after('change_summary');
        });

        Schema::create('cms_section_schemas', function (Blueprint $table) {
            $table->id();
            $table->string('type', 64);
            $table->unsignedSmallInteger('version')->default(1);
            $table->string('display_name');
            $table->string('category', 64)->default('editorial')->index();
            $table->text('description')->nullable();
            $table->json('config_schema');
            $table->json('default_config');
            $table->json('layout_variants')->nullable();
            $table->json('allowed_page_types')->nullable();
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();
            $table->unique(['type', 'version']);
        });

        Schema::create('cms_section_templates', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('type', 64)->index();
            $table->unsignedSmallInteger('schema_version')->default(1);
            $table->string('layout_variant', 64)->nullable();
            $table->json('content');
            $table->json('layout')->nullable();
            $table->json('style')->nullable();
            $table->json('data_source')->nullable();
            $table->json('visibility')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('cms_global_sections', function (Blueprint $table) {
            $table->id();
            $table->string('key', 64)->unique();
            $table->string('type', 64)->index();
            $table->unsignedSmallInteger('schema_version')->default(1);
            $table->string('layout_variant', 64)->nullable();
            $table->string('locale', 16)->default('en')->index();
            $table->boolean('is_enabled')->default(true)->index();
            $table->json('content');
            $table->json('layout')->nullable();
            $table->json('style')->nullable();
            $table->json('data_source')->nullable();
            $table->json('visibility')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('updated_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::table('cms_sections', function (Blueprint $table) {
            $table->foreign('global_section_id')
                ->references('id')
                ->on('cms_global_sections')
                ->nullOnDelete();
        });

        Schema::create('cms_publication_schedules', function (Blueprint $table) {
            $table->id();
            $table->string('schedulable_type', 32); // page|article
            $table->unsignedBigInteger('schedulable_id');
            $table->string('action', 32); // publish|unpublish|archive
            $table->timestamp('scheduled_for')->index();
            $table->string('timezone', 64)->default('Asia/Dhaka');
            $table->string('status', 32)->default('pending')->index(); // pending|processing|done|cancelled|failed
            $table->text('failure_reason')->nullable();
            $table->timestamp('processed_at')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->index(['schedulable_type', 'schedulable_id']);
        });

        Schema::create('cms_media_assets', function (Blueprint $table) {
            $table->id();
            $table->string('disk', 32)->default('public');
            $table->string('path');
            $table->string('filename');
            $table->string('mime', 128)->nullable();
            $table->unsignedBigInteger('size_bytes')->default(0);
            $table->unsignedInteger('width')->nullable();
            $table->unsignedInteger('height')->nullable();
            $table->string('alt_text')->nullable();
            $table->json('focal_point')->nullable();
            $table->json('meta')->nullable();
            $table->foreignId('uploaded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->softDeletes();
            $table->index(['disk', 'path']);
        });

        Schema::create('cms_media_usages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('cms_media_asset_id')->constrained('cms_media_assets')->cascadeOnDelete();
            $table->string('usable_type', 64);
            $table->unsignedBigInteger('usable_id');
            $table->string('field_key', 64)->default('image');
            $table->timestamps();
            $table->unique(['cms_media_asset_id', 'usable_type', 'usable_id', 'field_key'], 'cms_media_usages_unique');
            $table->index(['usable_type', 'usable_id']);
        });

        Schema::create('cms_navigation_menus', function (Blueprint $table) {
            $table->id();
            $table->string('location', 64)->unique(); // header|footer|mobile|utility
            $table->string('name');
            $table->string('locale', 16)->default('en')->index();
            $table->boolean('is_published')->default(false)->index();
            $table->json('meta')->nullable();
            $table->foreignId('updated_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('cms_navigation_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('cms_navigation_menu_id')->constrained('cms_navigation_menus')->cascadeOnDelete();
            $table->foreignId('parent_id')->nullable()->constrained('cms_navigation_items')->cascadeOnDelete();
            $table->string('label');
            $table->string('link_type', 32)->default('url'); // url|page|category|brand|product|route
            $table->string('link_value')->nullable();
            $table->unsignedInteger('sort_order')->default(0);
            $table->boolean('is_enabled')->default(true);
            $table->json('meta')->nullable();
            $table->timestamps();
            $table->index(['cms_navigation_menu_id', 'sort_order']);
        });

        Schema::create('cms_form_definitions', function (Blueprint $table) {
            $table->id();
            $table->string('key', 64)->unique();
            $table->string('name');
            $table->string('locale', 16)->default('en');
            $table->json('fields');
            $table->json('settings')->nullable();
            $table->boolean('is_enabled')->default(true);
            $table->foreignId('updated_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('cms_form_submissions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('cms_form_definition_id')->constrained('cms_form_definitions')->cascadeOnDelete();
            $table->json('payload');
            $table->string('status', 32)->default('new')->index();
            $table->string('source_page')->nullable();
            $table->string('ip_hash', 64)->nullable();
            $table->foreignId('handled_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('handled_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('cms_form_submissions');
        Schema::dropIfExists('cms_form_definitions');
        Schema::dropIfExists('cms_navigation_items');
        Schema::dropIfExists('cms_navigation_menus');
        Schema::dropIfExists('cms_media_usages');
        Schema::dropIfExists('cms_media_assets');
        Schema::dropIfExists('cms_publication_schedules');

        Schema::table('cms_sections', function (Blueprint $table) {
            $table->dropForeign(['global_section_id']);
        });

        Schema::dropIfExists('cms_global_sections');
        Schema::dropIfExists('cms_section_templates');
        Schema::dropIfExists('cms_section_schemas');

        Schema::table('cms_revisions', function (Blueprint $table) {
            $table->dropColumn(['label', 'change_summary', 'includes_sections']);
        });

        Schema::table('cms_articles', function (Blueprint $table) {
            $table->dropConstrainedForeignId('created_by');
            $table->dropConstrainedForeignId('updated_by');
            $table->dropColumn(['scheduled_publish_at', 'archived_at', 'lock_version']);
        });

        Schema::table('cms_sections', function (Blueprint $table) {
            $table->dropConstrainedForeignId('created_by');
            $table->dropConstrainedForeignId('updated_by');
            $table->dropColumn([
                'schema_version', 'layout_variant', 'is_enabled', 'visibility',
                'layout', 'style', 'data_source', 'global_section_id',
            ]);
        });

        Schema::table('cms_pages', function (Blueprint $table) {
            $table->dropConstrainedForeignId('created_by');
            $table->dropConstrainedForeignId('updated_by');
            $table->dropColumn([
                'scheduled_publish_at', 'archived_at', 'lock_version', 'published_snapshot',
            ]);
        });
    }
};
