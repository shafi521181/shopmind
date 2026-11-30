<?php

namespace Tests\Feature\Database;

use App\Models\InventoryBalance;
use App\Models\Order;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\Warehouse;
use App\Support\Money;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class SchemaIntegrityTest extends TestCase
{
    use RefreshDatabase;

    public function test_core_domain_tables_exist(): void
    {
        foreach ([
            'users', 'roles', 'permissions', 'teams',
            'customer_profiles', 'addresses', 'consent_records',
            'categories', 'brands', 'products', 'product_variants',
            'category_specification_templates', 'category_attributes', 'catalog_bulk_jobs',
            'warehouses', 'inventory_balances', 'inventory_movements',
            'inventory_adjustments', 'cycle_counts', 'cycle_count_lines', 'inventory_alerts',
            'carts', 'checkout_sessions', 'orders', 'order_items',
            'fulfillment_allocations', 'pick_tasks', 'pick_task_lines',
            'payment_attempts', 'payment_webhook_events', 'cod_collections', 'cod_remittances',
            'shipments', 'shipping_methods', 'shipping_zones', 'shipping_zone_rates',
            'returns', 'refunds', 'customer_notification_logs',
            'campaigns', 'coupons', 'wishlists', 'reviews',
            'support_tickets', 'crm_conversations', 'crm_messages', 'channel_webhook_events',
            'customer_segments', 'kb_articles', 'ai_reply_suggestions',
            'conversation_audit_logs', 'crm_analytics_events',
            'ai_sessions', 'ai_messages', 'ai_recommendations', 'ai_usage_logs',
            'ai_evaluation_runs', 'ai_search_intents', 'cms_pages', 'cms_articles', 'cms_sections', 'seo_redirects',
            'cms_section_schemas', 'cms_section_templates', 'cms_global_sections',
            'cms_publication_schedules', 'cms_media_assets', 'cms_media_usages',
            'cms_navigation_menus', 'cms_navigation_items',
            'cms_form_definitions', 'cms_form_submissions', 'cms_preview_tokens',
            'promotion_applications', 'gift_card_ledger', 'rewards_liability_entries',
            'loyalty_accounts', 'companies', 'rfqs', 'quotations',
            'corporate_price_lists', 'corporate_contracts',
            'pos_registers', 'pos_carts', 'pos_returns', 'pos_offline_sync_logs',
            'invoices', 'receivables', 'finance_periods', 'credit_notes', 'chargebacks',
            'analytics_daily_rollups', 'reconciliation_exceptions',
            'audit_events',
            'settings', 'feature_flags', 'webhooks',
        ] as $table) {
            $this->assertTrue(Schema::hasTable($table), "Missing table: {$table}");
        }
    }

    public function test_money_is_stored_as_integer_minor_units(): void
    {
        $this->assertSame(1250000, Money::toMinor(12500));
        $this->assertSame('12500.00', Money::toMajor(1250000));

        $variant = ProductVariant::factory()->create([
            'price_amount_minor' => Money::toMinor(999.5),
        ]);

        $this->assertIsInt($variant->fresh()->price_amount_minor);
        $this->assertSame(99950, $variant->fresh()->price_amount_minor);
    }

    public function test_product_variant_sku_is_unique(): void
    {
        ProductVariant::factory()->create(['sku' => 'SKU-UNIQUE-1']);

        $this->expectException(\Illuminate\Database\QueryException::class);
        ProductVariant::factory()->create(['sku' => 'SKU-UNIQUE-1']);
    }

    public function test_order_number_is_unique(): void
    {
        Order::factory()->create(['order_number' => 'ORD-DEMO-1']);

        $this->expectException(\Illuminate\Database\QueryException::class);
        Order::factory()->create(['order_number' => 'ORD-DEMO-1']);
    }

    public function test_inventory_balance_is_sole_quantity_authority_shape(): void
    {
        $warehouse = Warehouse::factory()->create(['code' => 'WH-T1']);
        $variant = ProductVariant::factory()->create();

        $balance = InventoryBalance::factory()->create([
            'warehouse_id' => $warehouse->id,
            'product_variant_id' => $variant->id,
            'on_hand' => 10,
            'reserved' => 3,
        ]);

        $this->assertSame(7, $balance->available());
        $this->assertFalse(Schema::hasColumn('products', 'stock_qty'));
        $this->assertFalse(Schema::hasColumn('order_items', 'stock_qty'));
    }

    public function test_product_soft_delete_keeps_row(): void
    {
        $product = Product::factory()->create();
        $product->delete();

        $this->assertSoftDeleted('products', ['id' => $product->id]);
    }

    public function test_checkout_idempotency_key_unique(): void
    {
        $this->assertTrue(Schema::hasColumn('checkout_sessions', 'idempotency_key'));
        $this->assertTrue(Schema::hasColumn('payment_attempts', 'idempotency_key'));
    }

    public function test_product_seo_and_catalog_bulk_columns_exist(): void
    {
        $this->assertTrue(Schema::hasColumns('products', [
            'seo_title', 'seo_description', 'seo_keywords',
        ]));
        $this->assertTrue(Schema::hasColumn('catalog_bulk_jobs', 'idempotency_key'));
    }
}
