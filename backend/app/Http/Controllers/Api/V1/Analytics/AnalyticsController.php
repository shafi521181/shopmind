<?php

namespace App\Http\Controllers\Api\V1\Analytics;

use App\Http\Controllers\Controller;
use App\Models\AnalyticsDailyRollup;
use App\Models\AnalyticsJobRun;
use App\Services\Analytics\AnalyticsReportService;
use App\Services\Analytics\AnalyticsRollupJob;
use App\Services\Analytics\CampaignAnalyticsService;
use App\Services\Analytics\MetricDefinitions;
use App\Services\Audit\AuditLogger;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AnalyticsController extends Controller
{
    public function __construct(
        private readonly AnalyticsReportService $reports,
        private readonly AnalyticsRollupJob $rollup,
        private readonly CampaignAnalyticsService $campaigns,
    ) {}

    public function definitions(): JsonResponse
    {
        return ApiResponse::data(MetricDefinitions::all());
    }

    public function dashboard(Request $request): JsonResponse
    {
        $data = $request->validate([
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date'],
            'channel' => ['nullable', 'string', 'in:all,storefront,b2b,pos'],
            'compare_from' => ['nullable', 'date'],
            'compare_to' => ['nullable', 'date'],
        ]);

        return ApiResponse::data($this->reports->dashboard(
            $data['from'] ?? null,
            $data['to'] ?? null,
            $data['channel'] ?? 'all',
            $data['compare_from'] ?? null,
            $data['compare_to'] ?? null,
        ));
    }

    public function rollups(Request $request): JsonResponse
    {
        $data = $request->validate([
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date'],
            'channel' => ['nullable', 'string'],
            'metric_key' => ['nullable', 'string'],
        ]);

        $q = AnalyticsDailyRollup::query()->orderBy('metric_date');
        if (! empty($data['from'])) {
            $q->whereDate('metric_date', '>=', $data['from']);
        }
        if (! empty($data['to'])) {
            $q->whereDate('metric_date', '<=', $data['to']);
        }
        if (! empty($data['channel'])) {
            $q->where('channel', $data['channel']);
        }
        if (! empty($data['metric_key'])) {
            $q->where('metric_key', $data['metric_key']);
        }

        return ApiResponse::data($q->limit(500)->get());
    }

    public function jobRuns(): JsonResponse
    {
        return ApiResponse::data(
            AnalyticsJobRun::query()->latest('id')->limit(50)->get(),
        );
    }

    public function campaigns(Request $request): JsonResponse
    {
        $data = $request->validate([
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date'],
            'channel' => ['nullable', 'string', 'in:all,storefront,b2b,pos'],
            'campaign_id' => ['nullable', 'integer', 'min:1'],
        ]);

        return ApiResponse::data($this->campaigns->report(
            $data['from'] ?? null,
            $data['to'] ?? null,
            isset($data['campaign_id']) ? (int) $data['campaign_id'] : null,
            $data['channel'] ?? 'all',
        ));
    }

    public function runRollup(Request $request): JsonResponse
    {
        $data = $request->validate([
            'date' => ['nullable', 'date'],
        ]);

        return ApiResponse::data($this->rollup->run($data['date'] ?? null), 201);
    }

    public function exportCsv(Request $request, AuditLogger $audit): StreamedResponse
    {
        $data = $request->validate([
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date'],
            'channel' => ['nullable', 'string', 'in:all,storefront,b2b,pos'],
        ]);

        $report = $this->reports->dashboard(
            $data['from'] ?? null,
            $data['to'] ?? null,
            $data['channel'] ?? 'all',
        );

        $audit->record('analytics.exported', $request->user(), null, [
            'from' => $report['from'],
            'to' => $report['to'],
            'channel' => $report['channel'],
        ], $request->user(), $request->ip());

        $filename = 'shopmind-analytics-'.$report['channel'].'-'.$report['from'].'.csv';

        return response()->streamDownload(function () use ($report): void {
            $out = fopen('php://output', 'w');
            fputcsv($out, ['section', 'key', 'label', 'value']);
            foreach ($report['metrics'] as $k => $v) {
                fputcsv($out, ['metric', $k, $report['definitions'][$k]['label'] ?? $k, $v]);
            }
            foreach ($report['product_performance'] as $row) {
                fputcsv($out, ['product', $row->sku ?? $row->product_variant_id, $row->product_name ?? '', $row->gmv]);
            }
            foreach ($report['category_performance'] as $row) {
                fputcsv($out, ['category', $row->category_name, $row->units.' units', $row->gmv]);
            }
            fclose($out);
        }, $filename, ['Content-Type' => 'text/csv; charset=UTF-8']);
    }
}
