<?php

namespace App\Services\Analytics;

use App\Models\Campaign;
use App\Models\PromotionApplication;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Campaign performance from recorded promotion_applications + orders.
 * Never fabricates impressions/clicks; BDT is canonical settlement currency.
 */
class CampaignAnalyticsService
{
    /**
     * @return array<string, mixed>
     */
    public function report(?string $from = null, ?string $to = null, ?int $campaignId = null, string $channel = 'all'): array
    {
        $tz = config('app.timezone', 'Asia/Dhaka');
        $start = $from ? now($tz)->parse($from)->startOfDay()->utc() : now($tz)->subDays(30)->startOfDay()->utc();
        $end = $to ? now($tz)->parse($to)->endOfDay()->utc() : now($tz)->endOfDay()->utc();

        if (! Schema::hasTable('promotion_applications') || ! Schema::hasTable('campaigns')) {
            return [
                'currency_code' => 'BDT',
                'from' => $start->timezone($tz)->toDateString(),
                'to' => $end->timezone($tz)->toDateString(),
                'channel' => $channel,
                'campaigns' => [],
                'totals' => $this->emptyTotals(),
                'metric_quality' => [
                    'discount_amount_minor' => 'unavailable',
                    'attributed_orders_count' => 'unavailable',
                    'attributed_gmv_minor' => 'unavailable',
                    'impressions' => 'unavailable',
                    'clicks' => 'unavailable',
                ],
                'notes' => ['promotion_applications table missing — no campaign attribution available.'],
            ];
        }

        // One row per (campaign_id, order_id) for GMV — prevents double-counting when multiple rules fire.
        $orderAgg = PromotionApplication::query()
            ->from('promotion_applications as pa')
            ->join('orders as o', 'o.id', '=', 'pa.order_id')
            ->whereNotNull('pa.campaign_id')
            ->whereNull('pa.reversed_at')
            ->whereBetween('pa.applied_at', [$start, $end])
            ->whereNotIn('o.status', ['cancelled', 'returned'])
            ->whereNotIn('o.payment_status', ['failed', 'refunded'])
            ->when($campaignId, fn ($q) => $q->where('pa.campaign_id', $campaignId))
            ->when($channel !== 'all', fn ($q) => $q->where('o.channel', $channel))
            ->groupBy('pa.campaign_id', 'pa.order_id')
            ->select([
                'pa.campaign_id',
                'pa.order_id',
                DB::raw('MAX(o.total_amount_minor) as order_gmv_minor'),
                DB::raw('MAX(o.currency_code) as currency_code'),
                DB::raw('SUM(pa.discount_amount_minor) as order_discount_minor'),
                DB::raw('COUNT(pa.id) as applications_on_order'),
            ]);

        $perCampaign = DB::query()
            ->fromSub($orderAgg, 'oa')
            ->groupBy('oa.campaign_id')
            ->select([
                'oa.campaign_id',
                DB::raw('COUNT(DISTINCT oa.order_id) as attributed_orders_count'),
                DB::raw('SUM(oa.order_gmv_minor) as attributed_gmv_minor'),
                DB::raw('SUM(oa.order_discount_minor) as discount_amount_minor'),
                DB::raw('SUM(oa.applications_on_order) as applications_count'),
            ])
            ->get()
            ->keyBy('campaign_id');

        $campaignQuery = Campaign::query()->orderByDesc('id');
        if ($campaignId) {
            $campaignQuery->where('id', $campaignId);
        } else {
            $ids = $perCampaign->keys()->all();
            if ($ids !== []) {
                $campaignQuery->whereIn('id', $ids);
            } else {
                $campaignQuery->whereRaw('1 = 0');
            }
        }
        $campaigns = $campaignQuery->limit(100)->get();

        $rows = [];
        foreach ($campaigns as $campaign) {
            $agg = $perCampaign->get($campaign->id);
            $rows[] = [
                'campaign_id' => $campaign->id,
                'name' => $campaign->name,
                'status' => $campaign->status,
                'currency_code' => 'BDT',
                'applications_count' => (int) ($agg->applications_count ?? 0),
                'attributed_orders_count' => (int) ($agg->attributed_orders_count ?? 0),
                'discount_amount_minor' => (int) ($agg->discount_amount_minor ?? 0),
                'attributed_gmv_minor' => (int) ($agg->attributed_gmv_minor ?? 0),
                'metric_quality' => [
                    'discount_amount_minor' => 'tracked',
                    'attributed_orders_count' => 'tracked',
                    'attributed_gmv_minor' => 'tracked',
                    'impressions' => 'unavailable',
                    'clicks' => 'unavailable',
                    'roas' => 'unavailable',
                ],
            ];
        }

        usort($rows, fn ($a, $b) => $b['attributed_gmv_minor'] <=> $a['attributed_gmv_minor']);

        $totals = [
            'currency_code' => 'BDT',
            'campaigns_with_attribution' => count($rows),
            'applications_count' => array_sum(array_column($rows, 'applications_count')),
            'attributed_orders_count' => array_sum(array_column($rows, 'attributed_orders_count')),
            'discount_amount_minor' => array_sum(array_column($rows, 'discount_amount_minor')),
            'attributed_gmv_minor' => array_sum(array_column($rows, 'attributed_gmv_minor')),
        ];

        return [
            'currency_code' => 'BDT',
            'from' => $start->timezone($tz)->toDateString(),
            'to' => $end->timezone($tz)->toDateString(),
            'channel' => $channel,
            'campaigns' => $rows,
            'totals' => $totals,
            'metric_quality' => [
                'discount_amount_minor' => 'tracked',
                'attributed_orders_count' => 'tracked',
                'attributed_gmv_minor' => 'tracked',
                'impressions' => 'unavailable',
                'clicks' => 'unavailable',
                'roas' => 'unavailable',
            ],
            'anti_double_count' => [
                'attributed_gmv_minor counts each order once per campaign even if multiple promotion rules applied.',
                'discount_amount_minor sums non-reversed promotion_applications only.',
                'Cancelled, returned, failed, and refunded orders are excluded.',
            ],
            'notes' => [
                'Settlement currency is BDT.',
                'Impressions/clicks/ROAS are unavailable without ad-platform delivery logs — not estimated.',
                'GA4/Meta campaign attribution remains UNVERIFIED (mock tracking default).',
            ],
        ];
    }

    /**
     * @return array<string, int|string>
     */
    private function emptyTotals(): array
    {
        return [
            'currency_code' => 'BDT',
            'campaigns_with_attribution' => 0,
            'applications_count' => 0,
            'attributed_orders_count' => 0,
            'discount_amount_minor' => 0,
            'attributed_gmv_minor' => 0,
        ];
    }
}
