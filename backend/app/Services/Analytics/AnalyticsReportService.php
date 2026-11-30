<?php

namespace App\Services\Analytics;

use App\Models\AiRecommendation;
use App\Models\AiSearchIntent;
use App\Models\CheckoutSession;
use App\Models\InventoryBalance;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\PosSale;
use App\Models\PromotionApplication;
use App\Models\SupportTicket;
use App\Support\FinanceDate;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class AnalyticsReportService
{
    /**
     * @return array<string, mixed>
     */
    public function dashboard(
        ?string $from = null,
        ?string $to = null,
        string $channel = 'all',
        ?string $compareFrom = null,
        ?string $compareTo = null,
    ): array {
        $core = $this->computeWindow($from, $to, $channel);

        if ($compareFrom && $compareTo) {
            $prev = $this->computeWindow($compareFrom, $compareTo, $channel);
            $core['comparison'] = [
                'from' => $prev['from'],
                'to' => $prev['to'],
                'metrics' => $prev['metrics'],
            ];
        }

        return $core;
    }

    /**
     * @return array<string, mixed>
     */
    private function computeWindow(?string $from, ?string $to, string $channel): array
    {
        $window = FinanceDate::dayWindow($from, $to);
        $defs = MetricDefinitions::all();

        // Exclude cancelled, returned, failed-payment, and fully refunded orders from sales metrics.
        $orderQuery = Order::query()
            ->whereBetween('placed_at', [$window['start'], $window['end']])
            ->whereNotIn('status', ['cancelled', 'returned'])
            ->whereNotIn('payment_status', ['failed', 'refunded']);
        if ($channel !== 'all') {
            $orderQuery->where('channel', $channel);
        }

        $ordersPlaced = (clone $orderQuery)->count();
        $gmv = (int) (clone $orderQuery)->sum('total_amount_minor');

        $capturesQuery = DB::table('payment_transactions as pt')
            ->join('orders as o', 'o.id', '=', 'pt.order_id')
            ->where('pt.type', 'capture')
            ->where('pt.status', 'posted')
            ->whereBetween('pt.posted_at', [$window['start'], $window['end']]);
        if ($channel !== 'all') {
            $capturesQuery->where('o.channel', $channel);
        }
        $captures = (int) $capturesQuery->sum('pt.amount_minor');

        $refundsQuery = DB::table('refunds as r')
            ->join('orders as o', 'o.id', '=', 'r.order_id')
            ->where('r.status', 'posted')
            ->whereBetween('r.posted_at', [$window['start'], $window['end']]);
        if ($channel !== 'all') {
            $refundsQuery->where('o.channel', $channel);
        }
        $refunds = (int) $refundsQuery->sum('r.amount_minor');
        $netPayments = max(0, $captures - $refunds);

        $settlements = $channel === 'all'
            ? (int) DB::table('payment_settlements')
                ->where('status', 'posted')
                ->whereBetween('settlement_date', [
                    $window['start']->timezone($window['timezone'])->toDateString(),
                    $window['end']->timezone($window['timezone'])->toDateString(),
                ])
                ->sum('net_amount_minor')
            : 0;

        $checkoutStarted = $channel === 'all' || $channel === 'storefront'
            ? CheckoutSession::query()->whereBetween('created_at', [$window['start'], $window['end']])->count()
            : 0;
        $conversionBps = $checkoutStarted > 0 ? (int) round(($ordersPlaced / $checkoutStarted) * 10000) : 0;

        $unitsSold = (int) OrderItem::query()
            ->whereIn('order_id', (clone $orderQuery)->select('id'))
            ->sum('quantity');

        $avgOnHand = (int) round((float) InventoryBalance::query()->avg('on_hand'));
        $turnoverBps = $avgOnHand > 0 ? (int) round(($unitsSold / $avgOnHand) * 10000) : 0;

        // Batched customer acquisition vs repeat check (no N+1).
        $customerCounts = Order::query()
            ->whereBetween('placed_at', [$window['start'], $window['end']])
            ->where('payment_status', 'paid')
            ->whereNotIn('status', ['cancelled', 'returned'])
            ->whereNotNull('user_id')
            ->when($channel !== 'all', fn ($q) => $q->where('channel', $channel))
            ->select('user_id', DB::raw('COUNT(*) as order_cnt'))
            ->groupBy('user_id')
            ->get();

        $totalPaidCustomers = $customerCounts->count();
        $repeatCustomers = $customerCounts->where('order_cnt', '>=', 2)->count();
        $repeatBps = $totalPaidCustomers > 0 ? (int) round(($repeatCustomers / $totalPaidCustomers) * 10000) : 0;
        $aovMinor = $ordersPlaced > 0 ? intdiv($gmv, $ordersPlaced) : 0;
        $newCustomers = $channel === 'all'
            ? \App\Models\User::query()
                ->where('type', 'customer')
                ->whereBetween('created_at', [$window['start'], $window['end']])
                ->count()
            : 0;
        $abandonedCarts = ($channel === 'all' || $channel === 'storefront') && Schema::hasTable('carts')
            ? \App\Models\Cart::query()
                ->where('status', 'open')
                ->where('updated_at', '<=', now()->subHours(24))
                ->count()
            : 0;

        $campaignDiscount = Schema::hasTable('promotion_applications')
            ? (int) PromotionApplication::query()
                ->join('orders', 'orders.id', '=', 'promotion_applications.order_id')
                ->whereBetween('promotion_applications.created_at', [$window['start'], $window['end']])
                ->whereNull('promotion_applications.reversed_at')
                ->when($channel !== 'all', fn ($q) => $q->where('orders.channel', $channel))
                ->sum('promotion_applications.discount_amount_minor')
            : 0;

        $searchCount = ($channel === 'all' || $channel === 'storefront') && Schema::hasTable('ai_search_intents')
            ? AiSearchIntent::query()->whereBetween('created_at', [$window['start'], $window['end']])->count()
            : 0;

        $aiRecs = ($channel === 'all' || $channel === 'storefront') && Schema::hasTable('ai_recommendations')
            ? AiRecommendation::query()->whereBetween('created_at', [$window['start'], $window['end']])->count()
            : 0;

        $tickets = $channel === 'all' && Schema::hasTable('support_tickets')
            ? SupportTicket::query()->whereBetween('created_at', [$window['start'], $window['end']])->count()
            : 0;

        $b2bGmv = ($channel === 'all' || $channel === 'b2b')
            ? (int) Order::query()
                ->whereBetween('placed_at', [$window['start'], $window['end']])
                ->where('channel', 'b2b')
                ->whereNotIn('status', ['cancelled', 'returned'])
                ->whereNotIn('payment_status', ['failed', 'refunded'])
                ->sum('total_amount_minor')
            : 0;

        $posSales = ($channel === 'all' || $channel === 'pos')
            ? (int) PosSale::query()
                ->whereBetween('sold_at', [$window['start'], $window['end']])
                ->where('status', 'completed')
                ->sum('total_amount_minor')
            : 0;

        $productPerf = DB::table('order_items as oi')
            ->join('orders as o', 'o.id', '=', 'oi.order_id')
            ->leftJoin('product_variants as pv', 'pv.id', '=', 'oi.product_variant_id')
            ->leftJoin('products as p', 'p.id', '=', 'pv.product_id')
            ->leftJoin('categories as c', 'c.id', '=', 'p.category_id')
            ->whereBetween('o.placed_at', [$window['start'], $window['end']])
            ->whereNotIn('o.status', ['cancelled', 'returned'])
            ->whereNotIn('o.payment_status', ['failed', 'refunded'])
            ->when($channel !== 'all', fn ($q) => $q->where('o.channel', $channel))
            ->select(
                'oi.product_variant_id',
                DB::raw('MAX(oi.sku) as sku'),
                DB::raw('MAX(COALESCE(p.name, oi.name_snapshot)) as product_name'),
                DB::raw('MAX(c.name) as category_name'),
                DB::raw('SUM(oi.quantity) as units'),
                DB::raw('SUM(oi.line_total_amount_minor) as gmv'),
            )
            ->groupBy('oi.product_variant_id')
            ->orderByDesc('units')
            ->limit(25)
            ->get();

        $categoryPerf = DB::table('order_items as oi')
            ->join('orders as o', 'o.id', '=', 'oi.order_id')
            ->leftJoin('product_variants as pv', 'pv.id', '=', 'oi.product_variant_id')
            ->leftJoin('products as p', 'p.id', '=', 'pv.product_id')
            ->leftJoin('categories as c', 'c.id', '=', 'p.category_id')
            ->whereBetween('o.placed_at', [$window['start'], $window['end']])
            ->whereNotIn('o.status', ['cancelled', 'returned'])
            ->whereNotIn('o.payment_status', ['failed', 'refunded'])
            ->when($channel !== 'all', fn ($q) => $q->where('o.channel', $channel))
            ->select(
                DB::raw('COALESCE(c.name, "Uncategorized") as category_name'),
                DB::raw('SUM(oi.quantity) as units'),
                DB::raw('SUM(oi.line_total_amount_minor) as gmv'),
            )
            ->groupBy(DB::raw('COALESCE(c.name, "Uncategorized")'))
            ->orderByDesc('gmv')
            ->limit(20)
            ->get();

        $dailySeries = DB::table('orders')
            ->whereBetween('placed_at', [$window['start'], $window['end']])
            ->whereNotIn('status', ['cancelled', 'returned'])
            ->whereNotIn('payment_status', ['failed', 'refunded'])
            ->when($channel !== 'all', fn ($q) => $q->where('channel', $channel))
            ->select(
                DB::raw('DATE(placed_at) as day'),
                DB::raw('COUNT(*) as orders_count'),
                DB::raw('SUM(total_amount_minor) as gmv_minor'),
            )
            ->groupBy(DB::raw('DATE(placed_at)'))
            ->orderBy('day')
            ->get();

        $metrics = [
            'orders_placed_count' => $ordersPlaced,
            'orders_placed_gmv_minor' => $gmv,
            'aov_minor' => $aovMinor,
            'payments_captured_amount_minor' => $captures,
            'refunds_posted_amount_minor' => $refunds,
            'recognized_revenue_amount_minor' => $netPayments,
            'settlements_received_amount_minor' => $settlements,
            'conversion_rate_bps' => $conversionBps,
            'product_units_sold' => $unitsSold,
            'inventory_turnover_bps' => $turnoverBps,
            'new_customers_count' => $newCustomers,
            'repeat_customers_count' => $repeatCustomers,
            'customer_repeat_rate_bps' => $repeatBps,
            'paid_customers_count' => $totalPaidCustomers,
            'campaign_discount_amount_minor' => $campaignDiscount,
            'abandoned_carts_count' => $abandonedCarts,
            'search_queries_count' => $searchCount,
            'ai_recommendation_clicks_count' => $aiRecs,
            'support_tickets_opened_count' => $tickets,
            'b2b_orders_gmv_minor' => $b2bGmv,
            'pos_sales_amount_minor' => $posSales,
        ];

        return [
            'timezone' => $window['timezone'],
            'from' => $window['start']->timezone($window['timezone'])->toDateString(),
            'to' => $window['end']->timezone($window['timezone'])->toDateString(),
            'channel' => $channel,
            'metrics' => $metrics,
            'definitions' => collect($metrics)->mapWithKeys(fn ($_, $key) => [$key => $defs[$key] ?? null])->all(),
            'product_performance' => $productPerf,
            'category_performance' => $categoryPerf,
            'daily_series' => $dailySeries,
            'anti_double_count' => [
                'orders_placed_gmv_minor excludes cancelled, returned, failed-payment, and refunded orders.',
                'recognized_revenue_amount_minor equals captures minus posted refunds (cash basis).',
                'pos_sales_amount_minor is POS ledger; b2b_orders_gmv_minor is channel slice of orders.',
            ],
            'limitations' => [
                'Recognized revenue defaults to net posted payment captures (cash basis proxy), not full accrual.',
                'Inventory turnover is a proxy using current on_hand average.',
                'AI recommendation count reflects generated recommendation records.',
            ],
        ];
    }
}
