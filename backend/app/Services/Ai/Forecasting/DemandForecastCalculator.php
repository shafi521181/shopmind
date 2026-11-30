<?php

namespace App\Services\Ai\Forecasting;

/**
 * Deterministic baseline: simple moving average over the calendar lookback window
 * (zero-sales days included). Optional winsorization caps extreme daily spikes.
 * Never invents calibrated confidence or accuracy claims.
 */
class DemandForecastCalculator
{
    public function method(): string
    {
        return 'sma_daily_baseline_v1';
    }

    /**
     * @param  array<string, int>  $daily  date => units
     * @return array{
     *   avg_daily_demand: float,
     *   estimated_demand: int,
     *   data_quality: string,
     *   uncertainty_label: string,
     *   coverage_days: float|null,
     *   stockout_risk: string,
     *   suggested_reorder_qty: int
     * }
     */
    public function calculate(
        array $daily,
        int $windowDays,
        int $horizonDays,
        int $available,
        int $incoming,
        int $leadTimeDays,
        int $minHistoryDays,
        float $outlierMultiplier,
    ): array {
        $windowDays = max(1, $windowDays);
        $horizonDays = max(1, $horizonDays);
        $series = array_values($daily);
        $rawTotal = (int) array_sum($series);
        $sellingDays = count(array_filter($series, fn (int $u) => $u > 0));

        $capped = $this->winsorize($series, $outlierMultiplier);
        $avgDaily = $rawTotal > 0 ? round(array_sum($capped) / $windowDays, 4) : 0.0;
        $estimated = (int) ceil($avgDaily * $horizonDays);

        $quality = $this->dataQuality($rawTotal, $sellingDays, $windowDays, $minHistoryDays);
        $uncertainty = match ($quality) {
            'zero' => 'No eligible sales in the input window — demand estimate is zero, not a confidence score.',
            'new' => 'New or short history — estimate is exploratory and not calibrated.',
            'sparse' => 'Sparse sales history — uncertainty is high; not a calibrated confidence.',
            default => 'Baseline moving-average estimate — not a calibrated confidence interval.',
        };

        $coverage = $avgDaily > 0 ? round($available / $avgDaily, 2) : null;
        $risk = $this->stockoutRisk($coverage, $leadTimeDays, $horizonDays, $quality);
        $targetCoverDays = $leadTimeDays + $horizonDays;
        $need = (int) ceil($avgDaily * $targetCoverDays);
        $suggested = max(0, $need - $available - max(0, $incoming));
        if (in_array($quality, ['zero', 'new'], true) && $rawTotal === 0) {
            $suggested = 0;
        }

        return [
            'avg_daily_demand' => $avgDaily,
            'estimated_demand' => $estimated,
            'data_quality' => $quality,
            'uncertainty_label' => $uncertainty,
            'coverage_days' => $coverage,
            'stockout_risk' => $risk,
            'suggested_reorder_qty' => $suggested,
        ];
    }

    /**
     * @param  list<int>  $series
     * @return list<float>
     */
    private function winsorize(array $series, float $multiplier): array
    {
        if ($series === [] || $multiplier <= 0) {
            return array_map(fn (int $v) => (float) $v, $series);
        }
        $positive = array_values(array_filter($series, fn (int $v) => $v > 0));
        if ($positive === []) {
            return array_map(fn (int $v) => (float) $v, $series);
        }
        sort($positive);
        $median = $positive[(int) floor((count($positive) - 1) / 2)];
        $cap = max(1.0, $median * $multiplier);

        return array_map(fn (int $v) => min((float) $v, $cap), $series);
    }

    private function dataQuality(int $units, int $sellingDays, int $windowDays, int $minHistoryDays): string
    {
        if ($units === 0) {
            return 'zero';
        }
        if ($sellingDays < max(1, (int) ceil($minHistoryDays / 7))) {
            return 'new';
        }
        if ($sellingDays < $minHistoryDays || ($sellingDays / max(1, $windowDays)) < 0.15) {
            return 'sparse';
        }

        return 'ok';
    }

    private function stockoutRisk(?float $coverageDays, int $leadTimeDays, int $horizonDays, string $quality): string
    {
        if ($quality === 'zero' || $coverageDays === null) {
            return $quality === 'zero' ? 'low' : 'unknown';
        }
        if ($coverageDays <= $leadTimeDays) {
            return 'high';
        }
        if ($coverageDays <= $leadTimeDays + max(1, (int) ceil($horizonDays / 2))) {
            return 'medium';
        }

        return 'low';
    }
}
