<?php

namespace App\Services\Catalog;

use App\Enums\CatalogBulkJobStatus;
use App\Enums\ProductStatus;
use App\Exceptions\DomainException;
use App\Jobs\Catalog\ProcessCatalogBulkUpdateJob;
use App\Models\Brand;
use App\Models\CatalogBulkJob;
use App\Models\Category;
use App\Models\Product;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class BulkProductUpdateService
{
    public function __construct(
        private readonly AuditLogger $audit,
        private readonly ProductPublicationService $publication,
    ) {}

    /**
     * @param  array{
     *     idempotency_key: string,
     *     updates: list<array{id: int, fields: array<string, mixed>}>
     * }  $payload
     */
    public function enqueue(array $payload, User $actor, ?string $ip = null, ?string $correlationId = null): CatalogBulkJob
    {
        $existing = CatalogBulkJob::query()
            ->where('idempotency_key', $payload['idempotency_key'])
            ->first();

        if ($existing) {
            return $existing;
        }

        $this->validatePayload($payload['updates']);

        $job = CatalogBulkJob::query()->create([
            'job_uuid' => (string) Str::uuid(),
            'idempotency_key' => $payload['idempotency_key'],
            'requested_by' => $actor->id,
            'status' => CatalogBulkJobStatus::Pending,
            'total' => count($payload['updates']),
            'processed' => 0,
            'failed' => 0,
            'payload' => [
                'updates' => $payload['updates'],
                'ip' => $ip,
                'correlation_id' => $correlationId,
            ],
        ]);

        ProcessCatalogBulkUpdateJob::dispatch($job->id);

        return $job->refresh();
    }

    public function process(CatalogBulkJob $job): void
    {
        if ($job->status === CatalogBulkJobStatus::Completed) {
            return;
        }

        $job->forceFill([
            'status' => CatalogBulkJobStatus::Processing,
            'started_at' => $job->started_at ?? now(),
        ])->save();

        $errors = [];
        $processed = 0;
        $failed = 0;
        $updates = $job->payload['updates'] ?? [];
        $actor = $job->requester;
        $ip = $job->payload['ip'] ?? null;
        $correlationId = $job->payload['correlation_id'] ?? null;

        foreach ($updates as $row) {
            try {
                DB::transaction(function () use ($row, $actor, $ip, $correlationId) {
                    /** @var Product $product */
                    $product = Product::query()->lockForUpdate()->findOrFail($row['id']);
                    $fields = $row['fields'];
                    $allowed = collect($fields)->only([
                        'name', 'summary', 'description', 'is_featured',
                        'seo_title', 'seo_description', 'seo_keywords',
                        'brand_id', 'category_id', 'status',
                    ])->all();

                    $before = $product->only(array_keys($allowed));

                    if (isset($allowed['status'])) {
                        $next = ProductStatus::from($allowed['status']);
                        unset($allowed['status']);
                        if ($allowed !== []) {
                            $product->fill($allowed)->save();
                        }
                        $this->publication->transition($product->fresh(), $next, $actor, $ip, $correlationId);
                    } else {
                        $product->fill($allowed)->save();
                        $this->audit->record(
                            action: 'catalog.product.bulk_updated',
                            subject: $product,
                            before: $before,
                            after: $product->only(array_keys($before)),
                            actor: $actor,
                            ipAddress: $ip,
                            correlationId: $correlationId,
                        );
                    }
                });
                $processed++;
            } catch (\Throwable $e) {
                $failed++;
                $errors[] = [
                    'id' => $row['id'] ?? null,
                    'message' => $e->getMessage(),
                ];
            }
        }

        $job->forceFill([
            'processed' => $processed,
            'failed' => $failed,
            'errors' => $errors === [] ? null : $errors,
            'status' => $failed > 0 && $processed === 0
                ? CatalogBulkJobStatus::Failed
                : CatalogBulkJobStatus::Completed,
            'finished_at' => now(),
        ])->save();
    }

    /**
     * @param  list<array{id: int, fields: array<string, mixed>}>  $updates
     */
    private function validatePayload(array $updates): void
    {
        if ($updates === []) {
            throw ValidationException::withMessages([
                'updates' => ['At least one update is required.'],
            ]);
        }

        if (count($updates) > 500) {
            throw new DomainException('Bulk update limited to 500 products per job.', 422, 'bulk_limit_exceeded');
        }

        $ids = collect($updates)->pluck('id')->all();
        $found = Product::query()->whereIn('id', $ids)->pluck('id')->all();
        $missing = array_values(array_diff($ids, $found));
        if ($missing !== []) {
            throw ValidationException::withMessages([
                'updates' => ['Unknown product ids: '.implode(', ', $missing)],
            ]);
        }

        foreach ($updates as $index => $row) {
            if (empty($row['fields']) || ! is_array($row['fields'])) {
                throw ValidationException::withMessages([
                    "updates.{$index}.fields" => ['Each update requires a non-empty fields object.'],
                ]);
            }

            $disallowed = array_diff(array_keys($row['fields']), [
                'name', 'summary', 'description', 'is_featured',
                'seo_title', 'seo_description', 'seo_keywords',
                'brand_id', 'category_id', 'status',
            ]);
            if ($disallowed !== []) {
                throw ValidationException::withMessages([
                    "updates.{$index}.fields" => ['Disallowed fields: '.implode(', ', $disallowed)],
                ]);
            }

            // Prices/SKUs/stock must not be bulk-mutated through this endpoint.
            if (isset($row['fields']['status'])) {
                ProductStatus::from($row['fields']['status']);
            }
            if (isset($row['fields']['category_id']) && ! Category::query()->whereKey($row['fields']['category_id'])->exists()) {
                throw ValidationException::withMessages([
                    "updates.{$index}.fields.category_id" => ['Choose an existing category.'],
                ]);
            }
            if (isset($row['fields']['brand_id']) && ! Brand::query()->whereKey($row['fields']['brand_id'])->exists()) {
                throw ValidationException::withMessages([
                    "updates.{$index}.fields.brand_id" => ['Choose an existing brand.'],
                ]);
            }
        }
    }
}
