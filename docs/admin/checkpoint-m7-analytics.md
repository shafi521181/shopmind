# Checkpoint M7 — Analytics & Reporting

## Architecture & Metric Formulas
Authoritative calculations live in `backend/app/Services/Analytics/AnalyticsReportService.php` and `backend/app/Http/Controllers/Api/V1/Analytics/AnalyticsController.php`.

### Exclusion & Accounting Rules
- **Valid Orders (`orders_placed_count`, `orders_placed_gmv_minor`, `aov_minor`)**: Scoped to `orders.placed_at` within `[from, to]`, strictly excluding `status IN ('cancelled', 'returned')` and `payment_status IN ('failed', 'refunded')`, optionally filtered by `channel` (`all`, `storefront`, `pos`, `b2b`).
- **Average Order Value (`aov_minor`)**: `ordersPlaced > 0 ? intdiv(gmv, ordersPlaced) : 0`.
- **Payments Captured (`payments_captured_amount_minor`)**: Sum of `payment_transactions.amount_minor` where `type = 'capture'` and `status = 'posted'`, channel-scoped via joined `orders.channel`.
- **Refunds Posted (`refunds_posted_amount_minor`)**: Sum of `refunds.amount_minor` where `status = 'posted'`, channel-scoped via `orders.channel`.
- **Recognized Net Revenue (`recognized_revenue_amount_minor`)**: `max(0, captures - refunds)` (cash-basis proxy; does not double-count `payment_attempts`).
- **Customer Retention (`paid_customers_count`, `repeat_customers_count`, `customer_repeat_rate_bps`)**: Single batched `GROUP BY user_id` query across valid paid orders (`>= 2` orders = repeat).
- **Product & Category Performance**: Aggregated from `order_items` joined with `orders`, `product_variants`, `products`, and `categories` (respecting exclusion rules).

## API Endpoints & Admin UI
- `GET /api/v1/staff/analytics/dashboard` — supports `from`, `to`, `channel`, `compare_from`, `compare_to`, returning `metrics`, `comparison`, `definitions`, `product_performance`, `category_performance`, `daily_series`, `anti_double_count`, and `limitations`.
- `GET /api/v1/staff/analytics/job-runs` — exposes `AnalyticsJobRun` execution records.
- `GET /api/v1/staff/analytics/export.csv` — streamed CSV export gated by `analytics.export` and audited (`analytics.exported_csv`).
- UI (`admin/src/features/analytics/AnalyticsPages.tsx`) renders date presets (`7d` / `30d` / `90d`), comparison toggles, `DailyTrendChart`, `BreakdownBarList`, formula definitions table, and honest zero/empty states when seed orders are absent.
