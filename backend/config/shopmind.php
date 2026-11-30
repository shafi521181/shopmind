<?php

return [

    'frontend_url' => rtrim(env('FRONTEND_URL', 'http://127.0.0.1:3000'), '/'),
    'admin_url' => rtrim(env('ADMIN_URL', 'http://127.0.0.1:5174'), '/'),

    'auth' => [
        /*
        | Customer self-registration is public. Staff accounts are never
        | created through the public register endpoint.
        */
        'customer_types' => [
            'customer' => 'customer',
            'staff' => 'staff',
        ],

        'statuses' => [
            'pending' => 'pending',
            'active' => 'active',
            'suspended' => 'suspended',
        ],

        'staff_roles' => [
            'admin',
            'manager',
            'support',
        ],

        /*
        | When true, unverified customers may authenticate but gated routes
        | using the verified middleware remain blocked until confirmation.
        */
        'allow_unverified_login' => true,

        'password_reset_expire_minutes' => (int) env('AUTH_PASSWORD_RESET_EXPIRE', 60),
    ],

    'otp' => [
        'enabled' => (bool) env('OTP_ENABLED', false),
        'provider' => env('OTP_PROVIDER', 'null'), // null|log|twilio
        'length' => 6,
        'ttl_seconds' => (int) env('OTP_TTL_SECONDS', 300),
        'max_attempts' => (int) env('OTP_MAX_ATTEMPTS', 5),
        'twilio' => [
            'sid' => env('TWILIO_ACCOUNT_SID'),
            'token' => env('TWILIO_AUTH_TOKEN'),
            'from' => env('TWILIO_FROM_NUMBER'),
        ],
    ],

    'commerce' => [
        'cart_ttl_hours' => (int) env('CART_TTL_HOURS', 72),
        'checkout_ttl_minutes' => (int) env('CHECKOUT_TTL_MINUTES', 30),
        'reservation_ttl_minutes' => (int) env('RESERVATION_TTL_MINUTES', 30),
        'default_currency' => 'BDT',
        'tax_rate_bps' => (int) env('TAX_RATE_BPS', 0), // basis points; 0 = no tax in BD retail MVP
        'shipping_methods' => [
            'standard' => [
                'label' => 'Standard Delivery',
                'eligible_divisions' => ['*'],
                'base_amount_minor' => 8000, // 80.00 BDT
                'dhaka_amount_minor' => 6000,
            ],
            'express' => [
                'label' => 'Express Delivery',
                'eligible_divisions' => ['Dhaka'],
                'base_amount_minor' => 15000,
                'dhaka_amount_minor' => 12000,
            ],
        ],
        'payment_methods' => [
            'cod' => ['label' => 'Cash on Delivery', 'captures_immediately' => false],
            'sslcommerz' => ['label' => 'Card / SSLCommerz', 'captures_immediately' => false],
            'bkash' => ['label' => 'bKash', 'captures_immediately' => false],
        ],
        'cod' => [
            'enabled' => (bool) env('COD_ENABLED', true),
            'max_amount_minor' => (int) env('COD_MAX_AMOUNT_MINOR', 5000000), // 50,000 BDT
            'eligible_divisions' => ['Dhaka', 'Chattogram', 'Rajshahi', 'Khulna', 'Sylhet', 'Barishal', 'Rangpur', 'Mymensingh'],
            'blocked_districts' => [],
        ],
        'returns' => [
            'window_days' => (int) env('RETURN_WINDOW_DAYS', 7),
            'eligible_fulfillment' => ['fulfilled', 'partial'],
        ],
        'guest_tracking' => [
            'token_ttl_days' => (int) env('GUEST_TRACK_TOKEN_TTL_DAYS', 90),
        ],
        'promotions' => [
            'allow_coupon_stacking_default' => false,
            'max_combined_discount_bps' => (int) env('PROMO_MAX_COMBINED_DISCOUNT_BPS', 8000), // 80%
            'flash_sale_requires_approval' => true,
            'display_disclaimer' => 'Discounts are calculated server-side at checkout; displayed savings may change if cart contents change.',
        ],
        'rewards' => [
            'loyalty_enabled' => (bool) env('LOYALTY_ENABLED', true),
            'points_per_100_minor' => (int) env('LOYALTY_POINTS_PER_100_MINOR', 1), // 1 point per 1.00 BDT
            'max_redeem_percent_bps' => (int) env('LOYALTY_MAX_REDEEM_BPS', 5000), // 50% of subtotal
            'min_redeem_points' => (int) env('LOYALTY_MIN_REDEEM_POINTS', 100),
            'referral_reward_points' => (int) env('REFERRAL_REWARD_POINTS', 100),
            'referral_min_order_minor' => (int) env('REFERRAL_MIN_ORDER_MINOR', 100000), // 1000 BDT
            'gift_card_code_bytes' => 16,
            'points_expire_days' => (int) env('LOYALTY_POINTS_EXPIRE_DAYS', 365),
        ],
    ],

    'cms' => [
        'locales' => ['en', 'bn'],
        'default_locale' => env('CMS_DEFAULT_LOCALE', 'en'),
        'timezone' => env('CMS_TIMEZONE', 'Asia/Dhaka'),
        'require_approval_to_publish' => (bool) env('CMS_REQUIRE_APPROVAL', true),
        'homepage_section_keys' => ['hero', 'featured_categories', 'featured_products', 'promo_banner', 'editorial'],
        // Checkpoint B: draft content must never leak via public APIs (enforced in CmsPageService::publicBySlug).
        'public_requires_enabled_sections' => true,
        // Checkpoint C: prevent CMS page slugs colliding with commerce/app routes.
        // Intentionally excludes about/journal/help — those are CMS-managed pages.
        'reserved_slugs' => [
            'shop', 'brands', 'cart', 'checkout', 'account', 'ai', 'search',
            'compare', 'wishlist', 'login', 'register', 'api', 'admin', 'orders',
        ],
        'preview_ttl_minutes' => (int) env('CMS_PREVIEW_TTL_MINUTES', 30),
        'media_disk' => env('CMS_MEDIA_DISK', 'public'),
        'media_max_bytes' => (int) env('CMS_MEDIA_MAX_BYTES', 8_388_608),
        'nav_max_depth' => 4,
        'form_rate_limit_per_minute' => (int) env('CMS_FORM_RATE_LIMIT', 10),
        /*
        | Section types the public storefront PageRenderer actually implements.
        | Publish rejects enabled sections outside this list (Checkpoint E).
        | Aliases are canonicalized via SectionRegistry before check.
        */
        'publishable_section_types' => [
            'hero_slider',
            'editorial_hero',
            'image_text_split',
            'feature_grid',
            'trust_strip',
            'rich_text',
            'faq_accordion',
            'ai_search_banner',
            'help_order_rail',
            'blog_grid',
            'buying_guide_cards',
            'newsletter',
            'contact_form',
            'promo_banner',
            'custom_cta',
            // Checkpoint F — commerce / AI / chrome (storefront renderers required)
            'category_grid',
            'product_rail',
            'product_grid',
            'brand_grid',
            'brand_spotlight',
            'flash_deals',
            'countdown_campaign',
            'ai_assistant_cta',
            'ai_recommendation',
            'related_products',
            'testimonials',
            'announcement_bar',
            'global_footer_cta',
            'video_feature',
            'comparison_matrix',
            'corporate_rfq_form',
        ],
        'storefront_preview_url' => env('CMS_STOREFRONT_PREVIEW_URL', env('FRONTEND_URL', 'http://127.0.0.1:3000').'/preview/cms'),
        'storefront_revalidate_url' => env('CMS_STOREFRONT_REVALIDATE_URL', env('FRONTEND_URL', 'http://127.0.0.1:3000').'/api/revalidate/cms'),
        'storefront_revalidate_secret' => env('CMS_REVALIDATE_SECRET'),
    ],

    /*
    |--------------------------------------------------------------------------
    | B2B & POS (Phase 21)
    |--------------------------------------------------------------------------
    | Single-vendor corporate purchasing + physical retail.
    | Reuses catalog/inventory/orders/payments — no separate stock or finance ledgers.
    | Buyer PO references are not supplier procurement POs.
    | Offline POS must not silently bypass inventory or payment controls.
    */
    'b2b' => [
        'quote_validity_days' => (int) env('B2B_QUOTE_VALIDITY_DAYS', 14),
        'require_quote_approval' => (bool) env('B2B_REQUIRE_QUOTE_APPROVAL', true),
        'enforce_credit_limit' => (bool) env('B2B_ENFORCE_CREDIT_LIMIT', true),
    ],

    'pos' => [
        'default_currency' => 'BDT',
        'allow_offline_queue' => (bool) env('POS_ALLOW_OFFLINE_QUEUE', true),
        'offline_must_revalidate_inventory' => true,
        'offline_must_revalidate_payment' => true,
        'max_cash_variance_minor' => (int) env('POS_MAX_CASH_VARIANCE_MINOR', 5000),
        // Manual (staff) discounts require pos.manage and are capped at this share of subtotal.
        'max_manual_discount_bps' => (int) env('POS_MAX_MANUAL_DISCOUNT_BPS', 2000),
        'search_per_page' => 24,
        // Only methods with a verified in-store confirmation path may settle a sale.
        // Card terminals and wallet (bKash/Nagad) counter flows have no verified integration yet.
        'payment_methods' => [
            'cash' => ['label' => 'Cash', 'available' => true, 'reason' => null],
            'card' => [
                'label' => 'Card',
                'available' => false,
                'reason' => 'No verified card terminal integration is configured for in-store sales.',
            ],
            'mobile_wallet' => [
                'label' => 'bKash / Nagad',
                'available' => false,
                'reason' => 'Wallet payments need a verified merchant confirmation flow; none is configured for the counter.',
            ],
        ],
        /*
        | POS-HW-1 — hardware readiness. PHYSICAL_VERIFIED never auto-set.
        | Keyboard-wedge scanners use the focused search input (Enter terminates).
        | Receipts use browser print; no direct ESC/POS USB/Bluetooth adapter shipped.
        */
        'hardware' => [
            'physical_verified' => false,
            'receipt_paper_width_mm' => (int) env('POS_RECEIPT_PAPER_WIDTH_MM', 80), // 58|80
            'receipt_print_channel' => 'browser_print', // browser_print only — not escpos_usb
            'escpos_adapter_implemented' => false,
            'cash_drawer_adapter_implemented' => false,
            'usb_bluetooth_adapter_implemented' => false,
            'device_models' => 'UNKNOWN',
            'drivers' => 'UNKNOWN',
            'browser_os_requirements' => 'UNKNOWN until lab supplies Windows/macOS + Chrome/Edge versions',
        ],
    ],

    /*
    |--------------------------------------------------------------------------
    | Finance & Analytics (Phase 22)
    |--------------------------------------------------------------------------
    | Metrics distinguish: orders placed vs payments captured vs settlements
    | received vs recognized revenue. Exports are permission-gated and masked.
    | Dates default to Asia/Dhaka. Cost/profit uses variant cost when set;
    | otherwise COGS is marked incomplete — never invent supplier costs.
    */
    'finance' => [
        'timezone' => env('FINANCE_TIMEZONE', 'Asia/Dhaka'),
        'currency_code' => 'BDT',
        'recognized_revenue_basis' => env('FINANCE_REVENUE_BASIS', 'payment_captured'), // payment_captured|order_paid_status
        'require_approval_for_write_off' => true,
        'require_approval_for_period_close' => true,
        'mask_account_digits' => 4,
        'export_disk' => env('FINANCE_EXPORT_DISK', 'local'),
    ],

    'analytics' => [
        'timezone' => env('ANALYTICS_TIMEZONE', 'Asia/Dhaka'),
        'default_channel' => 'all',
        'retention_rollup_days' => (int) env('ANALYTICS_ROLLUP_RETENTION_DAYS', 730),
    ],

    /*
    |--------------------------------------------------------------------------
    | Payments — provider-independent
    |--------------------------------------------------------------------------
    | Set PAYMENT_PROVIDER=sandbox unless real credentials + docs are available.
    | Sandbox must never be presented as a live gateway.
    | NEVER store PAN / CVV / full track data in provider_payload.
    */
    'payments' => [
        'default_provider' => env('PAYMENT_PROVIDER', 'sandbox'), // sandbox|sslcommerz|bkash
        // Global authorize switch — still does NOT mean LIVE VERIFIED.
        'live_calls_authorized' => (bool) env('PAYMENT_LIVE_CALLS_AUTHORIZED', false),
        'sandbox' => [
            'enabled' => true,
            'mode_label' => 'SANDBOX — not a real payment',
            'webhook_secret' => env('PAYMENT_SANDBOX_WEBHOOK_SECRET', 'sandbox-webhook-secret'),
            'auto_capture' => true,
        ],
        'sslcommerz' => [
            'enabled' => (bool) env('SSLCOMMERZ_ENABLED', false),
            'store_id' => env('SSLCOMMERZ_STORE_ID'),
            'store_password' => env('SSLCOMMERZ_STORE_PASSWORD'),
            // true = https://sandbox.sslcommerz.com ; false = https://securepay.sslcommerz.com
            'sandbox' => (bool) env('SSLCOMMERZ_SANDBOX', true),
            'webhook_secret' => env('SSLCOMMERZ_WEBHOOK_SECRET'),
            'timeout_seconds' => (int) env('SSLCOMMERZ_TIMEOUT', 30),
            'live_calls_authorized' => (bool) env('PAYMENT_SSLCOMMERZ_LIVE_CALLS_AUTHORIZED', false),
        ],
        'bkash' => [
            'enabled' => (bool) env('BKASH_ENABLED', false),
            'app_key' => env('BKASH_APP_KEY'),
            'app_secret' => env('BKASH_APP_SECRET'),
            'username' => env('BKASH_USERNAME'),
            'password' => env('BKASH_PASSWORD'),
            // true = tokenized.sandbox.bka.sh ; false = tokenized.pay.bka.sh (v1.2.0-beta)
            'sandbox' => (bool) env('BKASH_SANDBOX', true),
            'base_url' => env('BKASH_BASE_URL'),
            'webhook_secret' => env('BKASH_WEBHOOK_SECRET'),
            'timeout_seconds' => (int) env('BKASH_TIMEOUT', 30),
            'live_calls_authorized' => (bool) env('PAYMENT_BKASH_LIVE_CALLS_AUTHORIZED', false),
            // Tokenized Checkout create `mode`. Default 0001; some portal docs cite 0011 — UNVERIFIED until merchant confirmation.
            'create_mode' => env('BKASH_CREATE_MODE', '0001'),
        ],
        // PAY-1C — bounded reconciliation for unresolved online attempts (uses provider queryStatus).
        'reconcile' => [
            'schedule_enabled' => (bool) env('PAYMENT_RECONCILE_SCHEDULE_ENABLED', true),
            'batch_limit' => (int) env('PAYMENT_RECONCILE_BATCH_LIMIT', 50),
            'min_interval_minutes' => (int) env('PAYMENT_RECONCILE_MIN_INTERVAL_MINUTES', 5),
            'min_age_minutes' => (int) env('PAYMENT_RECONCILE_MIN_AGE_MINUTES', 2),
            'stale_after_days' => (int) env('PAYMENT_RECONCILE_STALE_AFTER_DAYS', 7),
            'open_attempt_reuse_minutes' => (int) env('PAYMENT_OPEN_ATTEMPT_REUSE_MINUTES', 15),
        ],
    ],

    /*
    |--------------------------------------------------------------------------
    | CRM / Omnichannel (Phase 18)
    |--------------------------------------------------------------------------
    | Channels without official credentials use UnavailableLiveChannelProvider.
    | Website chat uses the first-party adapter. Never claim delivery without
    | provider confirmation. AI modes: automatic|approval_required|human_only.
    */
    'crm' => [
        'default_ai_mode' => env('CRM_DEFAULT_AI_MODE', 'approval_required'),
        'sla_hours' => (int) env('CRM_TICKET_SLA_HOURS', 24),
        // OMNI-1: mock Graph HTTP by default. Live sends require credentials + authorization.
        'mock_transport' => filter_var(env('CRM_MOCK_TRANSPORT', true), FILTER_VALIDATE_BOOLEAN),
        'live_sends_authorized' => filter_var(env('CRM_LIVE_SENDS_AUTHORIZED', false), FILTER_VALIDATE_BOOLEAN),
        // Live Automatic AI replies on social channels stay off until separately authorized.
        'live_auto_replies_authorized' => filter_var(env('CRM_LIVE_AUTO_REPLIES_AUTHORIZED', false), FILTER_VALIDATE_BOOLEAN),
        'webhook_max_age_seconds' => (int) env('CRM_WEBHOOK_MAX_AGE_SECONDS', 600),
        'http_timeout_seconds' => (int) env('CRM_HTTP_TIMEOUT_SECONDS', 5),
        'http_max_attempts' => (int) env('CRM_HTTP_MAX_ATTEMPTS', 3),
        'http_retry_backoff_ms' => [200, 500, 1000],
        // Free-form social replies must occur within this window after last customer inbound.
        'messaging_window_hours' => (int) env('CRM_MESSAGING_WINDOW_HOURS', 24),
        'graph_base_url' => env('META_GRAPH_BASE_URL', 'https://graph.facebook.com'),
        'graph_version' => env('META_GRAPH_VERSION', 'v21.0'),
        'accuracy_status' => 'UNVERIFIED',
        // LIVE_VERIFIED is never env-flipped — ops evidence only (CrmChannelReadinessService).
        'live_verified' => false,
        'lifecycle_stages' => ['lead', 'active', 'at_risk', 'churned', 'vip'],
        'consent_purposes' => [
            'marketing_email',
            'marketing_sms',
            'whatsapp',
            'messenger',
            'instagram',
            'personalization',
            'analytics',
            'advertising',
            'terms',
        ],
        /*
        | First-party CRM email campaigns (CRM-CAMP-1).
        | Default transport is mock — never opens SMTP unless transport=smtp AND authorized.
        | Delivery metrics come only from crm_campaign_recipients rows (no invented opens/clicks).
        */
        'campaigns' => [
            'transport' => env('CRM_CAMPAIGN_TRANSPORT', 'mock'),
            'live_sends_authorized' => filter_var(env('CRM_CAMPAIGN_LIVE_SENDS_AUTHORIZED', false), FILTER_VALIDATE_BOOLEAN),
            'consent_purpose' => 'marketing_email',
            'batch_size' => (int) env('CRM_CAMPAIGN_BATCH_SIZE', 50),
            'max_attempts' => (int) env('CRM_CAMPAIGN_MAX_ATTEMPTS', 3),
            'retry_backoff_seconds' => [30, 120, 300],
        ],
        'channels' => [
            'website' => [
                'enabled' => true,
                'capabilities' => ['chat', 'tickets'],
                'supports_delivery_receipts' => false,
                'webhook_secret' => env('WEBSITE_CHAT_WEBHOOK_SECRET', 'website-webhook-secret'),
                'mode_label' => 'Website (first-party) — delivery = recorded locally',
            ],
            'whatsapp' => [
                'enabled' => (bool) env('WHATSAPP_ENABLED', false),
                'access_token' => env('WHATSAPP_ACCESS_TOKEN'),
                'phone_number_id' => env('WHATSAPP_PHONE_NUMBER_ID'),
                'app_secret' => env('WHATSAPP_APP_SECRET', env('MESSENGER_APP_SECRET')),
                'webhook_verify_token' => env('WHATSAPP_WEBHOOK_VERIFY_TOKEN', env('WHATSAPP_WEBHOOK_SECRET')),
                'webhook_secret' => env('WHATSAPP_WEBHOOK_SECRET'),
                'supports_delivery_receipts' => true,
                // Official Cloud API: text + template outbound; inbound messages/statuses.
                'capabilities' => ['chat', 'templates', 'delivery_receipts', 'webhooks'],
                'unsupported' => ['broadcast_without_template', 'calls'],
            ],
            'messenger' => [
                'enabled' => (bool) env('MESSENGER_ENABLED', false),
                'page_access_token' => env('MESSENGER_PAGE_ACCESS_TOKEN'),
                'page_id' => env('MESSENGER_PAGE_ID'),
                'app_secret' => env('MESSENGER_APP_SECRET'),
                'webhook_verify_token' => env('MESSENGER_WEBHOOK_VERIFY_TOKEN', env('MESSENGER_WEBHOOK_SECRET')),
                'webhook_secret' => env('MESSENGER_WEBHOOK_SECRET'),
                'supports_delivery_receipts' => true,
                'capabilities' => ['chat', 'delivery_receipts', 'webhooks'],
                'unsupported' => ['stories_control', 'ads_messaging_without_permission'],
            ],
            'instagram' => [
                'enabled' => (bool) env('INSTAGRAM_ENABLED', false),
                'access_token' => env('INSTAGRAM_ACCESS_TOKEN'),
                'ig_user_id' => env('INSTAGRAM_USER_ID'),
                'app_secret' => env('INSTAGRAM_APP_SECRET', env('MESSENGER_APP_SECRET')),
                'webhook_verify_token' => env('INSTAGRAM_WEBHOOK_VERIFY_TOKEN', env('INSTAGRAM_WEBHOOK_SECRET')),
                'webhook_secret' => env('INSTAGRAM_WEBHOOK_SECRET'),
                'supports_delivery_receipts' => true,
                // Instagram Messaging API (via Meta) — human-agent messaging window rules apply in production.
                'capabilities' => ['chat', 'delivery_receipts', 'webhooks'],
                'unsupported' => ['feed_posts_as_dm', 'story_replies_as_broadcast'],
            ],
            // Explicitly unavailable — no official 1:1 messaging adapter in ShopMind.
            'linkedin' => [
                'enabled' => false,
                'capabilities' => [],
                'unsupported' => ['official_1to1_messaging_api'],
                'restriction' => 'LinkedIn does not expose a general-purpose consumer messaging API for this product.',
            ],
            'tiktok' => [
                'enabled' => false,
                'capabilities' => [],
                'unsupported' => ['official_1to1_messaging_api'],
                'restriction' => 'TikTok Business messaging is not integrated; no official ShopMind adapter.',
            ],
        ],
        'ai_replies' => [
            'sandbox' => true,
            'mode_label' => 'SANDBOX AI suggestions — not a live LLM unless configured',
            'max_confidence_auto_send' => 0.92,
        ],
    ],

    /*
    |--------------------------------------------------------------------------
    | AI Intelligence Engine (Phase 19)
    |--------------------------------------------------------------------------
    | Laravel orchestrates; OpenAI is server-side only when OPENAI_API_KEY is set.
    | Meilisearch indexes retrieval; MySQL remains authority for price/stock/specs.
    | Default provider is sandbox — never invents catalog facts.
    */
    'ai' => [
        'default_provider' => env('AI_PROVIDER', 'sandbox'), // sandbox|openai
        'mode_label' => env('AI_MODE_LABEL', 'SANDBOX AI — catalog facts from MySQL only'),
        'live_calls_authorized' => filter_var(env('AI_LIVE_CALLS_AUTHORIZED', false), FILTER_VALIDATE_BOOLEAN),
        'openai' => [
            'enabled' => (bool) env('OPENAI_ENABLED', false),
            'api_key' => env('OPENAI_API_KEY'),
            'organization' => env('OPENAI_ORGANIZATION'),
            'model' => env('OPENAI_MODEL', 'gpt-4o-mini'),
            'base_url' => env('OPENAI_BASE_URL', 'https://api.openai.com/v1'),
            'timeout_seconds' => (int) env('OPENAI_TIMEOUT', 20),
            'max_retries' => (int) env('OPENAI_MAX_RETRIES', 2),
            // AI-LIVE-1 — bounded backoff between retries (ms).
            'retry_backoff_ms' => [200, 500, 1000],
            'max_output_tokens' => (int) env('OPENAI_MAX_OUTPUT_TOKENS', 400),
        ],
        'meilisearch' => [
            'enabled' => (bool) env('MEILISEARCH_ENABLED', false),
            'host' => env('MEILISEARCH_HOST', 'http://127.0.0.1:7700'),
            'key' => env('MEILISEARCH_KEY'),
            'index' => env('MEILISEARCH_PRODUCTS_INDEX', 'products'),
            'timeout_seconds' => (int) env('MEILISEARCH_TIMEOUT', 5),
        ],
        'limits' => [
            'requests_per_minute' => (int) env('AI_RATE_LIMIT_PER_MINUTE', 20),
            'max_messages_per_session' => (int) env('AI_MAX_MESSAGES_PER_SESSION', 40),
            'max_context_messages' => (int) env('AI_MAX_CONTEXT_MESSAGES', 12),
            'token_budget_per_session' => (int) env('AI_TOKEN_BUDGET', 8000),
            'max_products_per_response' => 8,
            'max_tool_rounds' => (int) env('AI_MAX_TOOL_ROUNDS', 3),
            'session_idle_minutes' => (int) env('AI_SESSION_IDLE_MINUTES', 180),
        ],
        // Minor units per 1,000,000 tokens. Both must be set or cost is omitted.
        'pricing' => [
            'input_per_million_minor' => env('AI_PRICE_INPUT_PER_MILLION_MINOR'),
            'output_per_million_minor' => env('AI_PRICE_OUTPUT_PER_MILLION_MINOR'),
        ],
        'search' => [
            'mode' => 'lexical_enhanced',
            'ranking_version' => 'ai-sem-1.0',
            // Public catalog search pages paginate inside this candidate pool.
            'catalog_candidate_limit' => 200,
            // Vector retrieval. Default off so lexical-only environments stay unchanged.
            // Local deterministic provider needs no OpenAI; live OpenAI stays forbidden unless authorized.
            'semantic_enabled' => filter_var(env('AI_SEMANTIC_ENABLED', false), FILTER_VALIDATE_BOOLEAN),
            'embedding_provider' => env('AI_EMBEDDING_PROVIDER', 'local'), // local|openai
            'openai_embedding_model' => env('AI_OPENAI_EMBEDDING_MODEL', 'text-embedding-3-small'),
            'embedding_dimensions' => (int) env('AI_EMBEDDING_DIMENSIONS', 64),
            'hybrid_lexical_weight' => (float) env('AI_HYBRID_LEXICAL_WEIGHT', 0.55),
            'hybrid_semantic_weight' => (float) env('AI_HYBRID_SEMANTIC_WEIGHT', 0.45),
            'semantic_min_score' => (float) env('AI_SEMANTIC_MIN_SCORE', 0.05),
        ],
        'review_summary' => [
            // Local deterministic summarizer needs no OpenAI. Live path stays unavailable.
            'enabled' => filter_var(env('AI_REVIEW_SUMMARY_ENABLED', true), FILTER_VALIDATE_BOOLEAN),
            'provider' => env('AI_REVIEW_SUMMARY_PROVIDER', 'local'), // local|openai
            'min_reviews' => (int) env('AI_REVIEW_SUMMARY_MIN_REVIEWS', 3),
            'queue_per_minute' => (int) env('AI_REVIEW_SUMMARY_QUEUE_PER_MINUTE', 6),
            'label' => env('AI_REVIEW_SUMMARY_LABEL', 'AI-generated from approved customer reviews'),
        ],
        'forecast' => [
            // Deterministic SMA baseline — no live AI. Advisory only; never mutates inventory/POs.
            'enabled' => filter_var(env('AI_FORECAST_ENABLED', true), FILTER_VALIDATE_BOOLEAN),
            'horizons' => array_values(array_filter(array_map(
                'intval',
                explode(',', (string) env('AI_FORECAST_HORIZONS', '7,30,90'))
            ))),
            'input_window_days' => (int) env('AI_FORECAST_INPUT_WINDOW_DAYS', 90),
            'min_history_days' => (int) env('AI_FORECAST_MIN_HISTORY_DAYS', 14),
            'default_lead_time_days' => (int) env('AI_FORECAST_DEFAULT_LEAD_TIME_DAYS', 7),
            'outlier_multiplier' => (float) env('AI_FORECAST_OUTLIER_MULTIPLIER', 3.0),
            'queue_per_minute' => (int) env('AI_FORECAST_QUEUE_PER_MINUTE', 4),
        ],
        'visual_search' => [
            // Local histogram/edge fingerprints — NOT neural visual embeddings.
            'enabled' => filter_var(env('AI_VISUAL_SEARCH_ENABLED', true), FILTER_VALIDATE_BOOLEAN),
            'provider' => env('AI_VISUAL_SEARCH_PROVIDER', 'local'), // local|neural
            'neural_model' => env('AI_VISUAL_NEURAL_MODEL', 'unwired'),
            'feature_dimensions' => (int) env('AI_VISUAL_FEATURE_DIMENSIONS', 84),
            'min_score' => (float) env('AI_VISUAL_MIN_SCORE', 0.05),
            'max_upload_bytes' => (int) env('AI_VISUAL_MAX_UPLOAD_BYTES', 5_242_880),
            'min_dimension' => (int) env('AI_VISUAL_MIN_DIMENSION', 32),
            'max_dimension' => (int) env('AI_VISUAL_MAX_DIMENSION', 4096),
            'max_pixels' => (int) env('AI_VISUAL_MAX_PIXELS', 16_777_216),
        ],
        'fraud' => [
            // Deterministic triage scores only — never auto-reject / cancel / blacklist.
            'enabled' => filter_var(env('AI_FRAUD_ENABLED', true), FILTER_VALIDATE_BOOLEAN),
            'ruleset_version' => env('AI_FRAUD_RULESET_VERSION', 'ai-fraud-1.0'),
            'retention_days' => (int) env('AI_FRAUD_RETENTION_DAYS', 180),
            'queue_per_minute' => (int) env('AI_FRAUD_QUEUE_PER_MINUTE', 30),
            'bands' => [
                'medium' => (int) env('AI_FRAUD_BAND_MEDIUM', 30),
                'high' => (int) env('AI_FRAUD_BAND_HIGH', 60),
            ],
            'thresholds' => [
                'velocity_1h_medium' => (int) env('AI_FRAUD_VELOCITY_1H_MEDIUM', 3),
                'velocity_1h_high' => (int) env('AI_FRAUD_VELOCITY_1H_HIGH', 5),
                'duplicate_checkout_15m' => (int) env('AI_FRAUD_DUP_CHECKOUT_15M', 2),
                'value_median_multiplier' => (float) env('AI_FRAUD_VALUE_MEDIAN_MULT', 4.0),
                'value_absolute_minor' => (int) env('AI_FRAUD_VALUE_ABSOLUTE_MINOR', 5_000_000),
                'cod_high_minor' => (int) env('AI_FRAUD_COD_HIGH_MINOR', 3_000_000),
                'new_account_hours' => (int) env('AI_FRAUD_NEW_ACCOUNT_HOURS', 24),
                'new_account_high_minor' => (int) env('AI_FRAUD_NEW_ACCOUNT_HIGH_MINOR', 2_000_000),
                'phone_reuse_7d' => (int) env('AI_FRAUD_PHONE_REUSE_7D', 5),
            ],
            'weights' => [
                'failed_payment_each' => (int) env('AI_FRAUD_W_FAILED_EACH', 15),
                'failed_payments_cap' => (int) env('AI_FRAUD_W_FAILED_CAP', 30),
                'velocity_1h' => (int) env('AI_FRAUD_W_VELOCITY', 20),
                'velocity_1h_high' => (int) env('AI_FRAUD_W_VELOCITY_HIGH', 35),
                'duplicate_checkout' => (int) env('AI_FRAUD_W_DUP_CHECKOUT', 25),
                'unusual_value' => (int) env('AI_FRAUD_W_UNUSUAL_VALUE', 25),
                'cod_high_value' => (int) env('AI_FRAUD_W_COD_HIGH', 15),
                'new_account_high_value' => (int) env('AI_FRAUD_W_NEW_ACCOUNT', 20),
                'missing_phone' => (int) env('AI_FRAUD_W_MISSING_PHONE', 5),
                'phone_reuse' => (int) env('AI_FRAUD_W_PHONE_REUSE', 15),
            ],
        ],

        'locales' => ['en', 'bn'],
        'default_locale' => env('AI_DEFAULT_LOCALE', 'en'),
        'streaming' => (bool) env('AI_STREAMING_ENABLED', true),
        'forbid_order_actions' => true,
        'forbid_payment_actions' => true,
        'confidence_is_calibrated' => false, // never claim statistical calibration
    ],

    /*
    |--------------------------------------------------------------------------
    | Shipping providers
    |--------------------------------------------------------------------------
    | Default is sandbox adapter. Real courier APIs only when credentials exist.
    | Sandbox tracking events are explicitly labeled fictional.
    */
    'shipping_providers' => [
        'default' => env('SHIPPING_PROVIDER', 'sandbox'),
        // SHIP-LIVE-1 — never auto-claim LIVE_VERIFIED. Ops must authorize HTTP explicitly.
        'live_calls_authorized' => filter_var(env('SHIPPING_LIVE_CALLS_AUTHORIZED', false), FILTER_VALIDATE_BOOLEAN),
        'sandbox' => [
            'enabled' => true,
            'mode_label' => 'SANDBOX courier — tracking is fictional',
        ],
        'pathao' => [
            'enabled' => (bool) env('PATHAO_ENABLED', false),
            'client_id' => env('PATHAO_CLIENT_ID'),
            'client_secret' => env('PATHAO_CLIENT_SECRET'),
            // Merchant panel email + password used for OAuth password grant (issue-token).
            'username' => env('PATHAO_USERNAME'),
            'password' => env('PATHAO_PASSWORD'),
            'sandbox' => (bool) env('PATHAO_SANDBOX', true),
            'sandbox_base_url' => env('PATHAO_SANDBOX_BASE_URL', 'https://courier-api-sandbox.pathao.com'),
            'production_base_url' => env('PATHAO_PRODUCTION_BASE_URL', 'https://api-hermes.pathao.com'),
            'store_id' => (int) env('PATHAO_STORE_ID', 0),
            'default_city_id' => (int) env('PATHAO_DEFAULT_CITY_ID', 0),
            'default_zone_id' => (int) env('PATHAO_DEFAULT_ZONE_ID', 0),
            'sender_name' => env('PATHAO_SENDER_NAME'),
            'sender_phone' => env('PATHAO_SENDER_PHONE'),
            'delivery_type' => (int) env('PATHAO_DELIVERY_TYPE', 48), // 48 normal, 12 on-demand
            'item_type' => (int) env('PATHAO_ITEM_TYPE', 2), // 1 document, 2 parcel
            'default_item_weight_kg' => (float) env('PATHAO_DEFAULT_ITEM_WEIGHT_KG', 0.5),
            'timeout_seconds' => (int) env('PATHAO_TIMEOUT_SECONDS', 30),
            'max_attempts' => (int) env('PATHAO_HTTP_MAX_ATTEMPTS', 3),
            'retry_backoff_ms' => [200, 500, 1000],
            'live_calls_authorized' => filter_var(env('PATHAO_LIVE_CALLS_AUTHORIZED', false), FILTER_VALIDATE_BOOLEAN),
            // Merchant webhook shared secret (header X-PATHAO-Signature). Empty = webhook disabled.
            'webhook_secret' => env('PATHAO_WEBHOOK_SECRET'),
        ],
        'steadfast' => [
            'enabled' => (bool) env('STEADFAST_ENABLED', false),
            'api_key' => env('STEADFAST_API_KEY'),
            'secret_key' => env('STEADFAST_SECRET_KEY'),
            // Official merchant portal host (Packzy). No separate public sandbox host is documented.
            'sandbox' => (bool) env('STEADFAST_SANDBOX', true),
            'base_url' => env('STEADFAST_BASE_URL', 'https://portal.packzy.com/api/v1'),
            'timeout_seconds' => (int) env('STEADFAST_TIMEOUT_SECONDS', 30),
            'max_attempts' => (int) env('STEADFAST_HTTP_MAX_ATTEMPTS', 3),
            'retry_backoff_ms' => [200, 500, 1000],
            'live_calls_authorized' => filter_var(env('STEADFAST_LIVE_CALLS_AUTHORIZED', false), FILTER_VALIDATE_BOOLEAN),
            // Bearer token configured in Steadfast/Packzy merchant webhook settings. Empty = webhook disabled.
            'webhook_token' => env('STEADFAST_WEBHOOK_TOKEN'),
            // Optional HMAC of raw body with webhook_token when panel enables X-Signature.
            'webhook_require_signature' => (bool) env('STEADFAST_WEBHOOK_REQUIRE_SIGNATURE', false),
        ],
    ],

    /*
    |--------------------------------------------------------------------------
    | Courier tracking sync (polling)
    |--------------------------------------------------------------------------
    | Primary status sync path. Webhooks only trigger a re-fetch via provider APIs.
    */
    'shipping_sync' => [
        'batch_limit' => (int) env('SHIPPING_SYNC_BATCH_LIMIT', 50),
        'min_interval_minutes' => (int) env('SHIPPING_SYNC_MIN_INTERVAL_MINUTES', 10),
        'stale_after_days' => (int) env('SHIPPING_SYNC_STALE_AFTER_DAYS', 45),
        'schedule_enabled' => (bool) env('SHIPPING_SYNC_SCHEDULE_ENABLED', true),
    ],

    /*
    |--------------------------------------------------------------------------
    | Marketing measurement (TRACK-1) — GA4 + Meta Pixel / CAPI
    |--------------------------------------------------------------------------
    | Secrets stay server-side. Default transport is mock (no live API calls).
    | Live mode requires credentials + TRACKING_TRANSPORT=live (ops only).
    | Env names (never commit values): GA4_MEASUREMENT_ID, GA4_API_SECRET,
    | META_PIXEL_ID, META_CAPI_ACCESS_TOKEN, META_CAPI_TEST_EVENT_CODE.
    */
    'tracking' => [
        // Default remains mock. Live HTTP requires transport=live + TRACKING_LIVE_CALLS_AUTHORIZED
        // + channel credentials. Live delivery accuracy stays UNVERIFIED until ops validates.
        'transport' => env('TRACKING_TRANSPORT', 'mock'), // mock|live
        'live_calls_authorized' => filter_var(env('TRACKING_LIVE_CALLS_AUTHORIZED', false), FILTER_VALIDATE_BOOLEAN),
        'timeout_seconds' => (int) env('TRACKING_HTTP_TIMEOUT_SECONDS', 5),
        'max_attempts' => (int) env('TRACKING_HTTP_MAX_ATTEMPTS', 3),
        'retry_backoff_ms' => [200, 500, 1000],
        'ga4' => [
            'measurement_id' => env('GA4_MEASUREMENT_ID'),
            'api_secret' => env('GA4_API_SECRET'),
            'endpoint' => env('GA4_MP_ENDPOINT', 'https://www.google-analytics.com/mp/collect'),
        ],
        'meta' => [
            'pixel_id' => env('META_PIXEL_ID'),
            'access_token' => env('META_CAPI_ACCESS_TOKEN'),
            'test_event_code' => env('META_CAPI_TEST_EVENT_CODE'),
            'graph_version' => env('META_GRAPH_VERSION', 'v21.0'),
            'graph_base_url' => env('META_GRAPH_BASE_URL', 'https://graph.facebook.com'),
        ],
        // COD purchase fires once at order confirmation; online only after verified capture.
        'cod_purchase_on' => 'order_confirmed',
        'online_purchase_on' => 'payment_captured',
        'live_verified' => false, // flipped only after authorized production verification (ops)
        'accuracy_status' => 'UNVERIFIED',
    ],

    /*
    |--------------------------------------------------------------------------
    | FX / multi-currency display (FX-1)
    |--------------------------------------------------------------------------
    | BDT is the canonical settlement, checkout, payment, refund, loyalty and
    | inventory-valuation currency. Other codes are display-only estimates.
    | Live provider accuracy remains UNVERIFIED until authorized testing.
    */
    'fx' => [
        'enabled' => filter_var(env('FX_ENABLED', true), FILTER_VALIDATE_BOOLEAN),
        'settlement_currency' => 'BDT',
        'provider' => env('FX_PROVIDER', 'local_mock'), // local_mock|live (live refuses without auth)
        'live_calls_authorized' => filter_var(env('FX_LIVE_CALLS_AUTHORIZED', false), FILTER_VALIDATE_BOOLEAN),
        'rate_ttl_seconds' => (int) env('FX_RATE_TTL_SECONDS', 86_400),
        'rounding' => env('FX_ROUNDING', 'half_up'), // half_up only for FX-1
        'display_currencies' => ['BDT', 'USD', 'EUR', 'GBP'],
        'fraction_digits' => [
            'BDT' => 2,
            'USD' => 2,
            'EUR' => 2,
            'GBP' => 2,
        ],
        // Deterministic mock rates: quote major units per 1 BDT major unit.
        'mock_rates' => [
            'BDT' => '1',
            'USD' => '0.00820000',
            'EUR' => '0.00750000',
            'GBP' => '0.00650000',
        ],
        'accuracy_status' => 'UNVERIFIED',
    ],

    /*
    |--------------------------------------------------------------------------
    | Abandoned cart recovery (ABANDON-1)
    |--------------------------------------------------------------------------
    | Mock mail transport by default. Real SMTP requires MAIL_* +
    | ABANDONED_CART_MAIL_TRANSPORT=smtp + ABANDONED_CART_LIVE_SENDS_AUTHORIZED.
    | Delivery accuracy remains UNVERIFIED until ops confirms mailbox receipt.
    */
    'abandoned_cart' => [
        'enabled' => filter_var(env('ABANDONED_CART_ENABLED', true), FILTER_VALIDATE_BOOLEAN),
        'idle_hours' => (int) env('ABANDONED_CART_IDLE_HOURS', 24),
        'max_attempts' => (int) env('ABANDONED_CART_MAX_ATTEMPTS', 2),
        'min_hours_between_attempts' => (int) env('ABANDONED_CART_MIN_HOURS_BETWEEN', 48),
        'token_ttl_hours' => (int) env('ABANDONED_CART_TOKEN_TTL_HOURS', 72),
        'batch_limit' => (int) env('ABANDONED_CART_BATCH_LIMIT', 50),
        'schedule_enabled' => filter_var(env('ABANDONED_CART_SCHEDULE_ENABLED', true), FILTER_VALIDATE_BOOLEAN),
        'transport' => env('ABANDONED_CART_MAIL_TRANSPORT', 'mock'), // mock|smtp
        'live_sends_authorized' => filter_var(env('ABANDONED_CART_LIVE_SENDS_AUTHORIZED', false), FILTER_VALIDATE_BOOLEAN),
        'storefront_path' => env('ABANDONED_CART_STOREFRONT_PATH', '/cart/recover'),
        'accuracy_status' => 'UNVERIFIED',
    ],

    /*
    |--------------------------------------------------------------------------
    | Infrastructure readiness (INFRA-FINAL)
    |--------------------------------------------------------------------------
    | Documents production acceptance posture. Never auto-claims production verification.
    | Local Laragon ≠ production HTTPS / Redis / backup evidence.
    */
    /*
    |--------------------------------------------------------------------------
    | Commerce browser isolation (STAGING-DB-1)
    |--------------------------------------------------------------------------
    | Fail-closed guards for Playwright mutating journeys. Never enable against
    | shared Laragon MySQL ("shopmind ai"). Docker shopmind_staging preferred.
    */
    'commerce_isolation' => [
        'probe_enabled' => filter_var(env('COMMERCE_ISOLATION_PROBE', false), FILTER_VALIDATE_BOOLEAN),
        // Explicit second gate — must be true on the isolated API process only.
        'mutating_tests_authorized' => filter_var(env('COMMERCE_MUTATING_TESTS_AUTHORIZED', false), FILTER_VALIDATE_BOOLEAN),
        'allowed_database_names' => ['shopmind_staging', 'shopmind_browser_commerce'],
    ],

    'infra' => [
        'production_verified' => false,
        'required_php' => '^8.2',
        'required_mysql' => '8.x',
        'recommended_node' => '>=20 LTS',
        'recommended_redis' => '6+',
        'process_managers' => ['php-fpm', 'systemd queue worker', 'systemd schedule timer', 'next start / pm2', 'nginx'],
        'staging_verified' => false,
        'example_paths' => [
            'nginx' => 'infrastructure/nginx/shopmind.conf.example',
            'queue_unit' => 'infrastructure/systemd/shopmind-queue.service.example',
            'scheduler_timer' => 'infrastructure/systemd/shopmind-scheduler.timer.example',
            'backup' => 'infrastructure/scripts/backup-mysql.sh.example',
            'deploy' => 'infrastructure/scripts/deploy-release.sh.example',
            'validate' => 'infrastructure/scripts/validate-production-config.php',
            'compose' => 'infrastructure/docker-compose.prod.example.yml',
            'staging_compose' => 'infrastructure/docker-compose.staging.example.yml',
            'staging_checklist' => 'docs/ops/staging-deployment-checklist.md',
        ],
        'email_dns' => ['SPF', 'DKIM', 'DMARC'],
    ],

    /*
    |--------------------------------------------------------------------------
    | Mail delivery readiness (MAIL-LIVE)
    |--------------------------------------------------------------------------
    | Default remains mock/log. LIVE_VERIFIED is never env-flipped — ops evidence only.
    | Marketing streams (campaign / abandoned cart) keep their own transport + auth flags.
    | Transactional notifications stay separate from marketing_email consent.
    */
    'mail' => [
        'live_verified' => false,
        'live_sends_authorized' => filter_var(env('MAIL_LIVE_SENDS_AUTHORIZED', false), FILTER_VALIDATE_BOOLEAN),
        'max_attempts' => (int) env('MAIL_SEND_MAX_ATTEMPTS', 3),
        'retry_backoff_ms' => [200, 500, 1000],
        'bounce_webhooks_implemented' => false,
        'credential_env_keys' => [
            'MAIL_MAILER',
            'MAIL_HOST',
            'MAIL_PORT',
            'MAIL_USERNAME',
            'MAIL_PASSWORD',
            'MAIL_FROM_ADDRESS',
            'MAIL_FROM_NAME',
            'MAIL_LIVE_SENDS_AUTHORIZED',
            'CRM_CAMPAIGN_TRANSPORT',
            'CRM_CAMPAIGN_LIVE_SENDS_AUTHORIZED',
            'ABANDONED_CART_MAIL_TRANSPORT',
            'ABANDONED_CART_LIVE_SENDS_AUTHORIZED',
        ],
    ],

];
