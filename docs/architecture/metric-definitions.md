# Metric definitions (Phase 22)

Timezone: **Asia/Dhaka** unless noted. Amounts are integer minor units (`*_amount_minor`).

| Metric key | Source | Unit | Notes |
|------------|--------|------|-------|
| `orders_placed_count` | `orders.placed_at` non-cancelled | count | Demand only |
| `orders_placed_gmv_minor` | `sum(orders.total_amount_minor)` | amount_minor | Not recognized revenue |
| `payments_captured_amount_minor` | `payment_transactions` capture/posted | amount_minor | Do not also sum attempts |
| `settlements_received_amount_minor` | `payment_settlements.net_amount_minor` | amount_minor | Bank/provider batches |
| `recognized_revenue_amount_minor` | config basis → default captures | amount_minor | Policy-driven |
| `refunds_posted_amount_minor` | `refunds` posted/approved | amount_minor | Separate from chargebacks |
| `receivables_open_amount_minor` | `receivables` open/partial | amount_minor | B2B AR |
| `gift_card_liability_minor` | active `gift_cards.balance` | amount_minor | |
| `store_credit_liability_minor` | `store_credit_accounts.balance` | amount_minor | |
| `loyalty_points_outstanding` | `loyalty_accounts.points_balance` | count | Not BDT |
| `conversion_rate_bps` | orders / checkout sessions × 10000 | ratio_bps | |
| `product_units_sold` | `order_items.quantity` | count | |
| `inventory_turnover_bps` | units_sold / avg on_hand × 10000 | ratio_bps | Proxy |
| `customer_repeat_rate_bps` | repeat paid customers ratio | ratio_bps | |
| `campaign_discount_amount_minor` | non-reversed promo applications | amount_minor | |
| `search_queries_count` | `ai_search_intents` | count | |
| `ai_recommendation_clicks_count` | `ai_recommendations` | count | Volume proxy |
| `support_tickets_opened_count` | `support_tickets` | count | |
| `b2b_orders_gmv_minor` | orders `channel=b2b` | amount_minor | Channel slice |
| `pos_sales_amount_minor` | completed `pos_sales` | amount_minor | POS ledger |
| `gross_profit_minor` | revenue − known COGS | amount_minor | Incomplete without costs |

Registry code: `App\Services\Analytics\MetricDefinitions`.
