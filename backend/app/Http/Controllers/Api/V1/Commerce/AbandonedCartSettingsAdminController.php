<?php

namespace App\Http\Controllers\Api\V1\Commerce;

use App\Http\Controllers\Controller;
use App\Models\CartRecoverySend;
use App\Services\Commerce\AbandonedCart\AbandonedCartSettingsService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AbandonedCartSettingsAdminController extends Controller
{
    public function __construct(
        private readonly AbandonedCartSettingsService $settings,
    ) {}

    public function show(): JsonResponse
    {
        return ApiResponse::data($this->settings->overview());
    }

    public function update(Request $request): JsonResponse
    {
        $data = $request->validate([
            'enabled' => ['sometimes', 'boolean'],
            'idle_hours' => ['sometimes', 'integer', 'min:1', 'max:168'],
            'max_attempts' => ['sometimes', 'integer', 'min:1', 'max:5'],
            'min_hours_between_attempts' => ['sometimes', 'integer', 'min:1', 'max:336'],
        ]);

        return ApiResponse::data($this->settings->update($data, $request->user()));
    }

    public function sends(Request $request): JsonResponse
    {
        $perPage = min(50, max(1, (int) $request->input('per_page', 25)));
        $query = CartRecoverySend::query()->latest('id');

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        $paginator = $query->paginate($perPage);
        $paginator->getCollection()->transform(fn (CartRecoverySend $row) => [
            'id' => $row->id,
            'cart_id' => $row->cart_id,
            'attempt_no' => $row->attempt_no,
            'status' => $row->status,
            'suppress_reason' => $row->suppress_reason,
            'transport' => $row->transport,
            'recipient_masked' => $row->recipient_masked,
            'queued_at' => $row->queued_at?->toIso8601String(),
            'sent_at' => $row->sent_at?->toIso8601String(),
            'failed_at' => $row->failed_at?->toIso8601String(),
            'error_code' => $row->error_code,
        ]);

        return ApiResponse::data($paginator);
    }
}
