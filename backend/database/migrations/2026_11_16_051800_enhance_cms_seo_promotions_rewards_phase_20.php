<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('cms_pages', function (Blueprint $table) {
            $table->string('locale', 16)->default('en')->after('slug')->index();
            $table->string('translation_group')->nullable()->after('locale')->index(); // links EN/BN siblings
            $table->string('workflow_status', 32)->default('draft')->after('status')->index(); // draft|in_review|approved|published|archived
            $table->foreignId('reviewed_by')->nullable()->after('workflow_status')->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable()->after('reviewed_by');
            $table->foreignId('published_by')->nullable()->after('reviewed_at')->constrained('users')->nullOnDelete();
            $table->string('seo_title')->nullable()->after('template');
            $table->string('seo_description', 500)->nullable()->after('seo_title');
            $table->string('seo_keywords')->nullable()->after('seo_description');
            $table->string('canonical_url')->nullable()->after('seo_keywords');
            $table->boolean('noindex')->default(false)->after('canonical_url');
            $table->json('meta')->nullable()->after('noindex');
        });

        Schema::table('cms_articles', function (Blueprint $table) {
            $table->string('locale', 16)->default('en')->after('slug')->index();
            $table->string('translation_group')->nullable()->after('locale')->index();
            $table->string('type', 32)->default('blog')->after('translation_group')->index(); // blog|buying_guide|editorial
            $table->string('workflow_status', 32)->default('draft')->after('status')->index();
            $table->foreignId('reviewed_by')->nullable()->after('workflow_status')->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable()->after('reviewed_by');
            $table->foreignId('published_by')->nullable()->after('reviewed_at')->constrained('users')->nullOnDelete();
            $table->foreignId('authored_by')->nullable()->after('published_by')->constrained('users')->nullOnDelete();
            $table->string('seo_title')->nullable()->after('hero_image_path');
            $table->string('seo_description', 500)->nullable()->after('seo_title');
            $table->string('seo_keywords')->nullable()->after('seo_description');
            $table->string('canonical_url')->nullable()->after('seo_keywords');
            $table->boolean('noindex')->default(false)->after('canonical_url');
            $table->json('media_refs')->nullable()->after('noindex');
        });

        Schema::table('cms_sections', function (Blueprint $table) {
            $table->string('locale', 16)->nullable()->after('key');
            $table->boolean('is_homepage')->default(false)->after('sort_order')->index();
        });

        Schema::create('seo_redirects', function (Blueprint $table) {
            $table->id();
            $table->string('from_path')->unique();
            $table->string('to_path');
            $table->unsignedSmallInteger('status_code')->default(301);
            $table->boolean('is_active')->default(true)->index();
            $table->string('note')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::table('campaigns', function (Blueprint $table) {
            $table->string('workflow_status', 32)->default('draft')->after('status')->index();
            $table->boolean('is_flash_sale')->default(false)->after('workflow_status');
            $table->boolean('allow_coupon_stacking')->default(false)->after('is_flash_sale');
            $table->foreignId('approved_by')->nullable()->after('allow_coupon_stacking')->constrained('users')->nullOnDelete();
            $table->timestamp('approved_at')->nullable()->after('approved_by');
            $table->json('eligibility')->nullable()->after('summary'); // divisions, min_subtotal, customer_tiers
            $table->json('meta')->nullable()->after('eligibility');
        });

        Schema::table('promotion_rules', function (Blueprint $table) {
            $table->string('code', 64)->nullable()->after('type')->index();
            $table->unsignedInteger('max_uses_per_customer')->nullable()->after('priority');
            $table->boolean('stacks_with_coupons')->default(false)->after('max_uses_per_customer');
        });

        Schema::table('coupons', function (Blueprint $table) {
            $table->unsignedInteger('max_redemptions_per_user')->nullable()->after('max_redemptions');
            $table->boolean('stackable')->default(false)->after('max_redemptions_per_user');
            $table->boolean('requires_approval')->default(false)->after('stackable');
            $table->foreignId('approved_by')->nullable()->after('requires_approval')->constrained('users')->nullOnDelete();
            $table->timestamp('approved_at')->nullable()->after('approved_by');
            $table->json('eligibility')->nullable()->after('approved_at');
        });

        Schema::create('promotion_applications', function (Blueprint $table) {
            $table->id();
            $table->string('application_ref')->unique();
            $table->foreignId('order_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('campaign_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('promotion_rule_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('coupon_id')->nullable()->constrained()->nullOnDelete();
            $table->string('currency_code', 3)->default('BDT');
            $table->unsignedBigInteger('discount_amount_minor');
            $table->string('status', 32)->default('applied')->index(); // applied|reversed
            $table->json('breakdown')->nullable();
            $table->timestamp('applied_at');
            $table->timestamp('reversed_at')->nullable();
            $table->timestamps();
            $table->index(['order_id', 'status']);
        });

        Schema::table('loyalty_accounts', function (Blueprint $table) {
            $table->unsignedBigInteger('lifetime_earned')->default(0)->after('points_balance');
            $table->unsignedBigInteger('lifetime_burned')->default(0)->after('lifetime_earned');
            $table->timestamp('last_earned_at')->nullable()->after('lifetime_burned');
        });

        Schema::table('loyalty_ledger', function (Blueprint $table) {
            $table->string('idempotency_key')->nullable()->unique()->after('entry_ref');
            $table->timestamp('expires_at')->nullable()->after('occurred_at');
            $table->json('meta')->nullable()->after('expires_at');
        });

        Schema::table('referrals', function (Blueprint $table) {
            $table->timestamp('qualified_at')->nullable()->after('status');
            $table->foreignId('qualifying_order_id')->nullable()->after('qualified_at')->constrained('orders')->nullOnDelete();
            $table->unsignedBigInteger('reward_points')->default(0)->after('qualifying_order_id');
            $table->string('reward_status', 32)->default('pending')->after('reward_points'); // pending|granted|reversed
        });

        Schema::table('gift_cards', function (Blueprint $table) {
            $table->string('code_prefix', 8)->nullable()->after('code_hash');
            $table->foreignId('issued_to_user_id')->nullable()->after('status')->constrained('users')->nullOnDelete();
            $table->foreignId('issued_by')->nullable()->after('issued_to_user_id')->constrained('users')->nullOnDelete();
            $table->json('meta')->nullable()->after('expires_at');
        });

        Schema::create('gift_card_ledger', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gift_card_id')->constrained()->restrictOnDelete();
            $table->string('entry_ref')->unique();
            $table->string('idempotency_key')->nullable()->unique();
            $table->string('type', 32); // issue|redeem|reverse|expire|adjust
            $table->bigInteger('amount_minor_delta');
            $table->unsignedBigInteger('balance_after_minor');
            $table->string('currency_code', 3)->default('BDT');
            $table->string('reference_type', 32)->nullable();
            $table->unsignedBigInteger('reference_id')->nullable();
            $table->timestamp('occurred_at');
            $table->timestamps();
        });

        Schema::table('store_credit_ledger', function (Blueprint $table) {
            $table->string('idempotency_key')->nullable()->unique()->after('entry_ref');
            $table->string('reference_type', 32)->nullable()->after('currency_code');
            $table->unsignedBigInteger('reference_id')->nullable()->after('reference_type');
            $table->timestamp('expires_at')->nullable()->after('occurred_at');
            $table->json('meta')->nullable()->after('expires_at');
        });

        Schema::create('rewards_liability_entries', function (Blueprint $table) {
            $table->id();
            $table->string('entry_ref')->unique();
            $table->string('liability_type', 32); // loyalty_points|store_credit|gift_card
            $table->string('currency_code', 3)->default('BDT');
            $table->bigInteger('amount_minor_delta'); // positive = liability increase
            $table->unsignedBigInteger('balance_after_minor')->nullable();
            $table->string('reference_type', 64)->nullable();
            $table->unsignedBigInteger('reference_id')->nullable();
            $table->json('meta')->nullable();
            $table->timestamp('occurred_at')->index();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('rewards_liability_entries');

        Schema::table('store_credit_ledger', function (Blueprint $table) {
            $table->dropColumn(['idempotency_key', 'reference_type', 'reference_id', 'expires_at', 'meta']);
        });

        Schema::dropIfExists('gift_card_ledger');

        Schema::table('gift_cards', function (Blueprint $table) {
            $table->dropConstrainedForeignId('issued_to_user_id');
            $table->dropConstrainedForeignId('issued_by');
            $table->dropColumn(['code_prefix', 'meta']);
        });

        Schema::table('referrals', function (Blueprint $table) {
            $table->dropConstrainedForeignId('qualifying_order_id');
            $table->dropColumn(['qualified_at', 'reward_points', 'reward_status']);
        });

        Schema::table('loyalty_ledger', function (Blueprint $table) {
            $table->dropColumn(['idempotency_key', 'expires_at', 'meta']);
        });

        Schema::table('loyalty_accounts', function (Blueprint $table) {
            $table->dropColumn(['lifetime_earned', 'lifetime_burned', 'last_earned_at']);
        });

        Schema::dropIfExists('promotion_applications');

        Schema::table('coupons', function (Blueprint $table) {
            $table->dropConstrainedForeignId('approved_by');
            $table->dropColumn([
                'max_redemptions_per_user', 'stackable', 'requires_approval', 'approved_at', 'eligibility',
            ]);
        });

        Schema::table('promotion_rules', function (Blueprint $table) {
            $table->dropColumn(['code', 'max_uses_per_customer', 'stacks_with_coupons']);
        });

        Schema::table('campaigns', function (Blueprint $table) {
            $table->dropConstrainedForeignId('approved_by');
            $table->dropColumn([
                'workflow_status', 'is_flash_sale', 'allow_coupon_stacking', 'approved_at', 'eligibility', 'meta',
            ]);
        });

        Schema::dropIfExists('seo_redirects');

        Schema::table('cms_sections', function (Blueprint $table) {
            $table->dropColumn(['locale', 'is_homepage']);
        });

        Schema::table('cms_articles', function (Blueprint $table) {
            $table->dropConstrainedForeignId('reviewed_by');
            $table->dropConstrainedForeignId('published_by');
            $table->dropConstrainedForeignId('authored_by');
            $table->dropColumn([
                'locale', 'translation_group', 'type', 'workflow_status', 'reviewed_at',
                'seo_title', 'seo_description', 'seo_keywords', 'canonical_url', 'noindex', 'media_refs',
            ]);
        });

        Schema::table('cms_pages', function (Blueprint $table) {
            $table->dropConstrainedForeignId('reviewed_by');
            $table->dropConstrainedForeignId('published_by');
            $table->dropColumn([
                'locale', 'translation_group', 'workflow_status', 'reviewed_at',
                'seo_title', 'seo_description', 'seo_keywords', 'canonical_url', 'noindex', 'meta',
            ]);
        });
    }
};
