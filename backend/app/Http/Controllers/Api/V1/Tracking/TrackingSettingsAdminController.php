<?php

namespace App\Http\Controllers\Api\V1\Tracking;

use App\Http\Controllers\Controller;
use App\Models\TrackingDeliveryLog;
use App\Services\Tracking\TrackingSettingsService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TrackingSettingsAdminController extends Controller
{
    public function __construct(
        private readonly TrackingSettingsService $settings,
    ) {}

    public function show(): JsonResponse
    {
        return ApiResponse::data($this->settings->overview());
    }

    public function update(Request $request): JsonResponse
    {
        $data = $request->validate([
            'ga4' => ['sometimes', 'boolean'],
            'meta' => ['sometimes', 'boolean'],
        ]);

        return ApiResponse::data($this->settings->updateToggles($data, $request->user()));
    }

    public function deliveryLogs(Request $request): JsonResponse
    {
        $perPage = min(50, max(1, (int) $request->input('per_page', 25)));
        $paginator = TrackingDeliveryLog::query()
            ->latest('id')
            ->paginate($perPage);

        // Never expose raw secrets — payload_sanitized already redacted.
        $paginator->getCollection()->transform(fn (TrackingDeliveryLog $log) => [
            'id' => $log->id,
            'channel' => $log->channel,
            'event_name' => $log->event_name,
            'event_id' => $log->event_id,
            'order_number' => $log->order_number,
            'status' => $log->status,
            'skip_reason' => $log->skip_reason,
            'attempt_count' => $log->attempt_count,
            'sent_at' => $log->sent_at?->toIso8601String(),
            'payload_sanitized' => $log->payload_sanitized,
            'response_sanitized' => $log->response_sanitized,
        ]);

        return ApiResponse::data($paginator);
    }
}
