<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Exceptions\DomainException;
use App\Http\Controllers\Controller;
use App\Models\CatalogBulkJob;
use App\Services\Catalog\CatalogTransferService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use RuntimeException;

class AdminCatalogTransferController extends Controller
{
    public function __construct(private readonly CatalogTransferService $transfers) {}

    public function template(Request $request): JsonResponse
    {
        $format = $request->query('format') === 'xlsx' ? 'xlsx' : 'csv';

        return response()->json(['data' => $this->transfers->template($format)]);
    }

    public function preview(Request $request): JsonResponse
    {
        $data = $request->validate([
            'file' => ['required', 'file', 'max:2048'],
            'mode' => ['required', 'in:create_only,update_existing,upsert'],
            'column_map' => ['sometimes', 'array'],
            'column_map.*' => ['string', 'max:64'],
        ]);

        try {
            $job = $this->transfers->preview(
                $data['file'],
                $data['mode'],
                $data['column_map'] ?? [],
                $request->user(),
            );
        } catch (RuntimeException) {
            throw new DomainException('The spreadsheet could not be read.', 422, 'unreadable_file');
        }

        return response()->json(['data' => $this->present($job)], 201);
    }

    public function show(Request $request, string $jobUuid): JsonResponse
    {
        return response()->json(['data' => $this->present($this->owned($request, $jobUuid))]);
    }

    public function errors(Request $request, string $jobUuid): JsonResponse
    {
        $job = $this->owned($request, $jobUuid);

        return response()->json([
            'data' => [
                'filename' => 'import-errors.csv',
                'content' => $this->transfers->errorReport($job, $request->user()),
            ],
        ]);
    }

    public function execute(Request $request, string $jobUuid): JsonResponse
    {
        $data = $request->validate([
            'confirm' => ['required', 'accepted'],
            'acknowledge_price_changes' => ['sometimes', 'boolean'],
        ]);
        $job = $this->transfers->execute(
            $this->owned($request, $jobUuid),
            $request->user(),
            (bool) ($data['acknowledge_price_changes'] ?? false),
        );

        return response()->json(['data' => $this->present($job)]);
    }

    public function cancel(Request $request, string $jobUuid): JsonResponse
    {
        $job = $this->transfers->cancel($this->owned($request, $jobUuid), $request->user());

        return response()->json(['data' => $this->present($job)]);
    }

    public function history(Request $request): JsonResponse
    {
        $jobs = CatalogBulkJob::query()
            ->where('requested_by', $request->user()->id)
            ->where('payload->kind', 'catalog_import')
            ->latest('id')
            ->limit(50)
            ->get()
            ->map(fn (CatalogBulkJob $job) => $this->present($job))
            ->values();

        return response()->json(['data' => $jobs]);
    }

    public function export(Request $request): JsonResponse
    {
        $data = $request->validate([
            'format' => ['required', 'in:csv,xlsx'],
            'ids' => ['sometimes', 'array', 'max:500'],
            'ids.*' => ['integer'],
            'category_id' => ['sometimes', 'integer'],
            'brand_id' => ['sometimes', 'integer'],
            'status' => ['sometimes', 'in:draft,published,archived'],
            'product_type' => ['sometimes', 'string', 'max:32'],
        ]);
        $format = $data['format'];
        unset($data['format']);

        return response()->json(['data' => $this->transfers->export($data, $format)]);
    }

    private function owned(Request $request, string $jobUuid): CatalogBulkJob
    {
        $job = CatalogBulkJob::query()->where('job_uuid', $jobUuid)->firstOrFail();
        $payload = $job->payload ?? [];
        if (($payload['kind'] ?? '') !== 'catalog_import') {
            abort(404);
        }
        if ((int) $job->requested_by !== (int) $request->user()->id && $request->user()->staff_role?->value !== 'admin') {
            throw new DomainException('You can only open your own import jobs.', 403, 'forbidden_job');
        }

        return $job;
    }

    /**
     * @return array<string, mixed>
     */
    private function present(CatalogBulkJob $job): array
    {
        $payload = $job->payload ?? [];

        return [
            'id' => $job->job_uuid,
            'status' => $job->status->value,
            'filename' => $payload['filename'] ?? null,
            'file_type' => $payload['file_type'] ?? null,
            'mode' => $payload['mode'] ?? null,
            'phase' => $payload['phase'] ?? null,
            'total' => $job->total,
            'processed' => $job->processed,
            'failed' => $job->failed,
            'summary' => $payload['summary'] ?? [],
            'preview' => $payload['preview'] ?? [],
            'errors' => $job->errors ?? [],
            'started_at' => optional($job->started_at)?->toIso8601String(),
            'finished_at' => optional($job->finished_at)?->toIso8601String(),
            'queue_note' => $job->status->value === 'pending'
                ? 'Queued on the database queue. It stays queued until a worker runs.'
                : null,
        ];
    }
}
