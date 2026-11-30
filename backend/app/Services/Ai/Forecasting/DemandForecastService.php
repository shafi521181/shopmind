<?php

namespace App\Services\Ai\Forecasting;

use App\Jobs\GenerateDemandForecastBatch;
use App\Models\DemandForecast;
use App\Models\InventoryBalance;
use App\Models\ProductVariant;
use Carbon\CarbonImmutable;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\RateLimiter;

class DemandForecastService
{
    public function __construct(
        private readonly SalesDemandAggregator $aggregator,
        private readonly DemandForecastCalculator $calculator,
    ) {}

    public function enabled(): bool
    {
        return (bool) config('shopmind.ai.forecast.enabled', true);
    }

    /**
     * @return list<int>
     */
    public function horizons(): array
    {
        $raw = config('shopmind.ai.forecast.horizons', [7, 30, 90]);

        return array_values(array_unique(array_map('intval', $raw)));
    }

    public function queueGeneration(?int $warehouseId = null, ?int $variantId = null): bool
    {
        if (! $this->enabled()) {
            return false;
        }

        $key = 'demand-forecast:queue:'.($warehouseId ?? 'all').':'.($variantId ?? 'all');
        if (RateLimiter::tooManyAttempts($key, (int) config('shopmind.ai.forecast.queue_per_minute', 4))) {
            return false;
        }
        RateLimiter::hit($key, 60);

        $lock = Cache::lock('demand-forecast:lock:'.$key, 15);
        if (! $lock->get()) {
            return false;
        }

        try {
            GenerateDemandForecastBatch::dispatch($warehouseId, $variantId)->afterCommit();
        } finally {
            $lock->release();
        }

        return true;
    }

    /**
     * @return array{generated: int, unchanged: int, skipped: int}
     */
    public function generateBatch(?int $warehouseId = null, ?int $variantId = null): array
    {
        $report = ['generated' => 0, 'unchanged' => 0, 'skipped' => 0];
        if (! $this->enabled()) {
            return $report;
        }

        $targets = $this->targets($warehouseId, $variantId);
        $horizons = $this->horizons();
        $windowDays = max(7, (int) config('shopmind.ai.forecast.input_window_days', 90));
        $minHistory = max(1, (int) config('shopmind.ai.forecast.min_history_days', 14));
        $outlierMult = (float) config('shopmind.ai.forecast.outlier_multiplier', 3.0);
        $defaultLead = max(0, (int) config('shopmind.ai.forecast.default_lead_time_days', 7));
        $now = CarbonImmutable::now();
        $windowEnd = $now->endOfDay();
        $windowStart = $now->subDays($windowDays - 1)->startOfDay();

        foreach ($targets as $target) {
            $lead = $this->leadTimeDays((int) $target['product_variant_id'], $defaultLead);
            $sales = $this->aggregator->dailyUnits(
                (int) $target['product_variant_id'],
                $target['warehouse_id'],
                $windowStart,
                $windowEnd,
            );

            foreach ($horizons as $horizon) {
                $result = $this->persistOne(
                    $target,
                    $horizon,
                    $windowDays,
                    $windowStart,
                    $windowEnd,
                    $sales,
                    $lead,
                    $minHistory,
                    $outlierMult,
                );
                $report[$result]++;
            }
        }

        return $report;
    }

    /**
     * @param  array{product_id: int, product_variant_id: int, warehouse_id: int|null, available: int, reserved: int, incoming: int}  $target
     * @param  array{daily: array<string, int>, eligible_units: int, selling_days_with_demand: int, order_ids: list<int>}  $sales
     */
    private function persistOne(
        array $target,
        int $horizon,
        int $windowDays,
        CarbonImmutable $windowStart,
        CarbonImmutable $windowEnd,
        array $sales,
        int $lead,
        int $minHistory,
        float $outlierMult,
    ): string {
        $calc = $this->calculator->calculate(
            $sales['daily'],
            $windowDays,
            $horizon,
            (int) $target['available'],
            (int) $target['incoming'],
            $lead,
            $minHistory,
            $outlierMult,
        );

        $hash = hash('sha256', json_encode([
            'variant' => $target['product_variant_id'],
            'warehouse' => $target['warehouse_id'],
            'horizon' => $horizon,
            'window' => [$windowStart->toDateString(), $windowEnd->toDateString()],
            'units' => $sales['eligible_units'],
            'daily' => $sales['daily'],
            'available' => $target['available'],
            'reserved' => $target['reserved'],
            'incoming' => $target['incoming'],
            'lead' => $lead,
            'method' => $this->calculator->method(),
        ], JSON_UNESCAPED_UNICODE));

        $existing = DemandForecast::query()
            ->where('product_variant_id', $target['product_variant_id'])
            ->where('horizon_days', $horizon)
            ->when(
                $target['warehouse_id'] === null,
                fn ($q) => $q->whereNull('warehouse_id'),
                fn ($q) => $q->where('warehouse_id', $target['warehouse_id']),
            )
            ->first();

        if ($existing && $existing->source_content_hash === $hash) {
            return 'unchanged';
        }

        DemandForecast::query()->updateOrCreate(
            [
                'product_variant_id' => $target['product_variant_id'],
                'warehouse_id' => $target['warehouse_id'],
                'horizon_days' => $horizon,
            ],
            [
                'product_id' => $target['product_id'],
                'method' => $this->calculator->method(),
                'input_window_days' => $windowDays,
                'input_window_start' => $windowStart->toDateString(),
                'input_window_end' => $windowEnd->toDateString(),
                'eligible_units' => $sales['eligible_units'],
                'selling_days_with_demand' => $sales['selling_days_with_demand'],
                'avg_daily_demand' => $calc['avg_daily_demand'],
                'estimated_demand' => $calc['estimated_demand'],
                'available_stock' => $target['available'],
                'reserved_stock' => $target['reserved'],
                'incoming_stock' => $target['incoming'],
                'coverage_days' => $calc['coverage_days'],
                'stockout_risk' => $calc['stockout_risk'],
                'suggested_reorder_qty' => $calc['suggested_reorder_qty'],
                'lead_time_days' => $lead,
                'data_quality' => $calc['data_quality'],
                'uncertainty_label' => $calc['uncertainty_label'],
                'accuracy_status' => 'not_backtested',
                'accuracy_mape' => null,
                'advisory_only' => true,
                'source_content_hash' => $hash,
                'generated_at' => now(),
            ],
        );

        return 'generated';
    }

    /**
     * @return list<array{product_id: int, product_variant_id: int, warehouse_id: int|null, available: int, reserved: int, incoming: int}>
     */
    private function targets(?int $warehouseId, ?int $variantId): array
    {
        $balances = InventoryBalance::query()
            ->when($warehouseId, fn ($q) => $q->where('warehouse_id', $warehouseId))
            ->when($variantId, fn ($q) => $q->where('product_variant_id', $variantId))
            ->with('variant:id,product_id')
            ->orderBy('id')
            ->get();

        $targets = [];
        foreach ($balances as $balance) {
            $productId = (int) ($balance->variant?->product_id ?? 0);
            if ($productId < 1) {
                continue;
            }
            $targets[] = [
                'product_id' => $productId,
                'product_variant_id' => (int) $balance->product_variant_id,
                'warehouse_id' => (int) $balance->warehouse_id,
                'available' => $balance->available(),
                'reserved' => (int) $balance->reserved,
                'incoming' => (int) $balance->incoming,
            ];
        }

        // Also include variants with eligible sales but no balance row for the warehouse filter.
        if ($variantId || $warehouseId !== null) {
            return $targets;
        }

        $soldVariantIds = DB::table('order_items as oi')
            ->join('orders as o', 'o.id', '=', 'oi.order_id')
            ->whereNotIn('o.status', ['cancelled', 'returned'])
            ->whereNotIn('o.payment_status', ['pending', 'failed', 'refunded'])
            ->whereNotNull('o.warehouse_id')
            ->distinct()
            ->pluck('oi.product_variant_id')
            ->map(fn ($id) => (int) $id)
            ->all();

        $known = [];
        foreach ($targets as $t) {
            $known[$t['product_variant_id'].':'.$t['warehouse_id']] = true;
        }

        foreach ($soldVariantIds as $soldVariantId) {
            if ($variantId && $soldVariantId !== $variantId) {
                continue;
            }
            $variant = ProductVariant::query()->find($soldVariantId);
            if (! $variant) {
                continue;
            }
            // Skip if already covered by any warehouse balance for this variant.
            $hasBalance = false;
            foreach ($targets as $t) {
                if ($t['product_variant_id'] === $soldVariantId) {
                    $hasBalance = true;
                    break;
                }
            }
            if ($hasBalance) {
                continue;
            }
            $key = $soldVariantId.':null';
            if (isset($known[$key])) {
                continue;
            }
            $targets[] = [
                'product_id' => (int) $variant->product_id,
                'product_variant_id' => $soldVariantId,
                'warehouse_id' => null,
                'available' => 0,
                'reserved' => 0,
                'incoming' => 0,
            ];
        }

        return $targets;
    }

    private function leadTimeDays(int $variantId, int $default): int
    {
        if (! DB::getSchemaBuilder()->hasTable('product_supplier')) {
            return $default;
        }

        $lead = DB::table('product_supplier')
            ->where('product_variant_id', $variantId)
            ->orderByDesc('is_preferred')
            ->orderBy('lead_time_days')
            ->value('lead_time_days');

        return $lead !== null ? max(0, (int) $lead) : $default;
    }

    /**
     * @param  array<string, mixed>  $filters
     */
    public function paginate(array $filters = []): LengthAwarePaginator
    {
        $query = DemandForecast::query()
            ->with([
                'product:id,name,slug',
                'variant:id,sku,name,product_id',
                'warehouse:id,code,name',
            ])
            ->latest('generated_at');

        if (! empty($filters['warehouse_id'])) {
            $query->where('warehouse_id', (int) $filters['warehouse_id']);
        }
        if (! empty($filters['product_id'])) {
            $query->where('product_id', (int) $filters['product_id']);
        }
        if (! empty($filters['product_variant_id'])) {
            $query->where('product_variant_id', (int) $filters['product_variant_id']);
        }
        if (! empty($filters['horizon_days'])) {
            $query->where('horizon_days', (int) $filters['horizon_days']);
        }
        if (! empty($filters['stockout_risk'])) {
            $query->where('stockout_risk', (string) $filters['stockout_risk']);
        }
        if (! empty($filters['q'])) {
            $q = '%'.str_replace(['%', '_'], ['\\%', '\\_'], (string) $filters['q']).'%';
            $query->where(function ($builder) use ($q) {
                $builder->whereHas('product', fn ($p) => $p->where('name', 'like', $q))
                    ->orWhereHas('variant', fn ($v) => $v->where('sku', 'like', $q)->orWhere('name', 'like', $q));
            });
        }

        $perPage = min(max((int) ($filters['per_page'] ?? 25), 1), 100);

        return $query->paginate($perPage);
    }

    /**
     * @return array<string, mixed>
     */
    public function meta(): array
    {
        return [
            'enabled' => $this->enabled(),
            'method' => $this->calculator->method(),
            'horizons' => $this->horizons(),
            'input_window_days' => (int) config('shopmind.ai.forecast.input_window_days', 90),
            'default_lead_time_days' => (int) config('shopmind.ai.forecast.default_lead_time_days', 7),
            'advisory_only' => true,
            'accuracy_status' => 'not_backtested',
            'accuracy_note' => 'MAPE/backtesting is not run in AI-FCST-1. Do not treat estimates as calibrated accuracy.',
            'eligibility_rules' => [
                'exclude_order_status' => ['cancelled', 'returned'],
                'exclude_payment_status' => ['pending', 'failed', 'refunded'],
                'net_units' => 'max(0, quantity - quantity_cancelled)',
                'warehouse_key' => 'orders.warehouse_id',
            ],
            'live_ai' => false,
            'inventory_mutations' => false,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(DemandForecast $row): array
    {
        return [
            'id' => $row->id,
            'product_id' => $row->product_id,
            'product_name' => $row->product?->name,
            'product_slug' => $row->product?->slug,
            'product_variant_id' => $row->product_variant_id,
            'variant_sku' => $row->variant?->sku,
            'variant_name' => $row->variant?->name,
            'warehouse_id' => $row->warehouse_id,
            'warehouse_code' => $row->warehouse?->code,
            'warehouse_name' => $row->warehouse?->name,
            'horizon_days' => $row->horizon_days,
            'method' => $row->method,
            'input_window_days' => $row->input_window_days,
            'input_window_start' => optional($row->input_window_start)?->toDateString(),
            'input_window_end' => optional($row->input_window_end)?->toDateString(),
            'eligible_units' => $row->eligible_units,
            'selling_days_with_demand' => $row->selling_days_with_demand,
            'avg_daily_demand' => $row->avg_daily_demand,
            'estimated_demand' => $row->estimated_demand,
            'available_stock' => $row->available_stock,
            'reserved_stock' => $row->reserved_stock,
            'incoming_stock' => $row->incoming_stock,
            'coverage_days' => $row->coverage_days,
            'stockout_risk' => $row->stockout_risk,
            'suggested_reorder_qty' => $row->suggested_reorder_qty,
            'lead_time_days' => $row->lead_time_days,
            'data_quality' => $row->data_quality,
            'uncertainty_label' => $row->uncertainty_label,
            'accuracy_status' => $row->accuracy_status,
            'accuracy_mape' => $row->accuracy_mape,
            'advisory_only' => true,
            'generated_at' => optional($row->generated_at)?->toIso8601String(),
        ];
    }
}
