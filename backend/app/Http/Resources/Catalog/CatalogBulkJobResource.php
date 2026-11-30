<?php

namespace App\Http\Resources\Catalog;

use App\Models\CatalogBulkJob;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin CatalogBulkJob */
class CatalogBulkJobResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'job_uuid' => $this->job_uuid,
            'idempotency_key' => $this->idempotency_key,
            'status' => $this->status instanceof \BackedEnum ? $this->status->value : $this->status,
            'total' => $this->total,
            'processed' => $this->processed,
            'failed' => $this->failed,
            'errors' => $this->errors,
            'started_at' => optional($this->started_at)?->toIso8601String(),
            'finished_at' => optional($this->finished_at)?->toIso8601String(),
        ];
    }
}
