<?php

namespace App\Services\Analytics;

/**
 * Authoritative metric registry — every dashboard value maps here.
 * Prevents double-counting by naming exclusive sources.
 */
final class MetricDefinitions
{
    /**
     * @return array<string, array{
     *   label: string,
     *   source: string,
     *   unit: string,
     *   notes: string,
     *   excludes?: list<string>
     * }>
     */
    public static function all(): array
    {
        return [
            'orders_placed_count' => [
                'label' => 'Orders placed',
                'source' => 'orders.placed_at where status != cancelled',
                'unit' => 'count',
                'notes' => 'Demand signal only — not revenue.',
                'excludes' => ['payments_captured_amount_minor', 'settlements_received_amount_minor'],
            ],
            'orders_placed_gmv_minor' => [
                'label' => 'Orders placed GMV',
                'source' => 'sum(orders.total_amount_minor) for placed non-cancelled',
                'unit' => 'amount_minor',
                'notes' => 'Gross merchandise value at placement. Not recognized revenue.',
            ],
            'payments_captured_amount_minor' => [
                'label' => 'Payments captured',
                'source' => 'sum(payment_transactions.amount_minor) type=capture status=posted',
                'unit' => 'amount_minor',
                'notes' => 'Cash/gateway capture authority. Do not also sum payment_attempts.',
                'excludes' => ['orders_placed_gmv_minor', 'settlements_received_amount_minor'],
            ],
            'settlements_received_amount_minor' => [
                'label' => 'Settlements received',
                'source' => 'sum(payment_settlements.net_amount_minor) status=posted',
                'unit' => 'amount_minor',
                'notes' => 'Bank/provider settlement batches. Distinct from capture.',
            ],
            'recognized_revenue_amount_minor' => [
                'label' => 'Recognized revenue',
                'source' => 'config finance.recognized_revenue_basis (default payment_captured)',
                'unit' => 'amount_minor',
                'notes' => 'Default equals payments_captured. Not accrual accounting unless policy changes.',
            ],
            'refunds_posted_amount_minor' => [
                'label' => 'Refunds posted',
                'source' => 'sum(refunds.amount_minor) status in approved|posted|succeeded',
                'unit' => 'amount_minor',
                'notes' => 'Finance refund records; not double-counted with chargebacks.',
            ],
            'receivables_open_amount_minor' => [
                'label' => 'Open corporate receivables',
                'source' => 'sum(receivables.balance_amount_minor) status in open|partial',
                'unit' => 'amount_minor',
                'notes' => 'B2B AR exposure — not cash.',
            ],
            'gift_card_liability_minor' => [
                'label' => 'Gift card liability',
                'source' => 'sum(gift_cards.balance_amount_minor) status=active',
                'unit' => 'amount_minor',
                'notes' => 'Outstanding balances; ledger is audit trail.',
            ],
            'store_credit_liability_minor' => [
                'label' => 'Store credit liability',
                'source' => 'sum(store_credit_accounts.balance_amount_minor)',
                'unit' => 'amount_minor',
                'notes' => 'Customer credit outstanding.',
            ],
            'loyalty_points_outstanding' => [
                'label' => 'Loyalty points outstanding',
                'source' => 'sum(loyalty_accounts.points_balance) status=active',
                'unit' => 'count',
                'notes' => 'Points are not BDT; liability journal records monetary adjustments separately.',
            ],
            'conversion_rate_bps' => [
                'label' => 'Checkout conversion (bps)',
                'source' => 'orders_placed / checkout_sessions started * 10000',
                'unit' => 'ratio_bps',
                'notes' => 'Uses checkout_sessions created in window vs orders from those sessions when linked.',
            ],
            'product_units_sold' => [
                'label' => 'Product units sold',
                'source' => 'sum(order_items.quantity) for non-cancelled orders',
                'unit' => 'count',
                'notes' => 'Performance by variant; channel filter via orders.channel.',
            ],
            'inventory_turnover_bps' => [
                'label' => 'Inventory turnover proxy (bps)',
                'source' => 'units_sold / average_on_hand * 10000 (window)',
                'unit' => 'ratio_bps',
                'notes' => 'Proxy only — not GAAP inventory turns. Uses ATS on_hand snapshot.',
            ],
            'customer_repeat_rate_bps' => [
                'label' => 'Repeat customer rate (bps)',
                'source' => 'customers with >=2 paid orders / customers with >=1 paid order',
                'unit' => 'ratio_bps',
                'notes' => 'Retention proxy within lookback window.',
            ],
            'campaign_discount_amount_minor' => [
                'label' => 'Campaign discount given',
                'source' => 'sum(promotion_applications.discount_amount_minor) not reversed',
                'unit' => 'amount_minor',
                'notes' => 'Server-side promo applications only.',
            ],
            'search_queries_count' => [
                'label' => 'AI/catalog search queries',
                'source' => 'count(ai_search_intents) in window',
                'unit' => 'count',
                'notes' => 'Search analytics — not revenue.',
            ],
            'ai_recommendation_clicks_count' => [
                'label' => 'AI recommendation events',
                'source' => 'count(ai_recommendations) in window',
                'unit' => 'count',
                'notes' => 'Performance volume; conversion requires order join when available.',
            ],
            'support_tickets_opened_count' => [
                'label' => 'Support tickets opened',
                'source' => 'count(support_tickets) created in window',
                'unit' => 'count',
                'notes' => 'CRM support metric.',
            ],
            'b2b_orders_gmv_minor' => [
                'label' => 'B2B orders GMV',
                'source' => 'orders channel=b2b non-cancelled total_amount_minor',
                'unit' => 'amount_minor',
                'notes' => 'Corporate channel slice of orders_placed_gmv.',
            ],
            'pos_sales_amount_minor' => [
                'label' => 'POS sales amount',
                'source' => 'sum(pos_sales.total_amount_minor) status=completed',
                'unit' => 'amount_minor',
                'notes' => 'Physical retail; coincides with orders.channel=pos but counted from pos_sales to avoid double use with GMV dashboards that already include pos orders.',
            ],
            'gross_profit_minor' => [
                'label' => 'Estimated gross profit',
                'source' => 'recognized_revenue - estimated_cogs (variant.cost_amount_minor)',
                'unit' => 'amount_minor',
                'notes' => 'Incomplete when cost_amount_minor missing — flagged in report meta. Never invents cost.',
            ],
        ];
    }

    public static function get(string $key): ?array
    {
        return self::all()[$key] ?? null;
    }
}
