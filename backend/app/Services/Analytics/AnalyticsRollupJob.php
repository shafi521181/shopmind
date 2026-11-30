<?php

namespace App\Services\Analytics;

use App\Models\AnalyticsDailyRollup;
use App\Models\AnalyticsJobRun;
use App\Support\FinanceDate;
use Illuminate\Support\Str;

/**
 * Daily analytics materialization job (invoked via API or scheduler).
 */
class AnalyticsRollupJob
{
    public function __construct(
        private readonly AnalyticsReportService $reports,
    ) {}

    public function run(?string $date = null): AnalyticsJobRun
    {
        $target = FinanceDate::parse($date)->toDateString();
        $run = AnalyticsJobRun::query()->create([
            'job_ref' => 'ARJ-'.strtoupper(Str::random(10)),
            'job_type' => 'daily_rollup',
            'target_date' => $target,
            'status' => 'running',
            'started_at' => FinanceDate::now(),
        ]);

        try {
            $channels = ['all', 'storefront', 'b2b', 'pos'];
            $written = 0;
            foreach ($channels as $channel) {
                $dash = $this->reports->dashboard($target, $target, $channel);
                foreach ($dash['metrics'] as $key => $value) {
                    $def = MetricDefinitions::get($key);
                    AnalyticsDailyRollup::query()->updateOrCreate(
                        [
                            'metric_date' => $target,
                            'channel' => $channel,
                            'metric_key' => $key,
                        ],
                        [
                            'value_minor_or_count' => (int) $value,
                            'unit' => $def['unit'] ?? 'count',
                            'dimensions' => null,
                            'computed_at' => FinanceDate::now(),
                        ]
                    );
                    $written++;
                }
            }

            $run->status = 'completed';
            $run->meta = ['rows_written' => $written, 'timezone' => FinanceDate::timezone()];
            $run->finished_at = FinanceDate::now();
            $run->save();
        } catch (\Throwable $e) {
            $run->status = 'failed';
            $run->meta = ['error' => $e->getMessage()];
            $run->finished_at = FinanceDate::now();
            $run->save();
        }

        return $run->fresh();
    }
}
