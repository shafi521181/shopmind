<?php

namespace App\Http\Controllers\Api\V1\Payments;

use App\Http\Controllers\Controller;
use App\Services\Payments\PaymentProviderReadinessService;
use App\Services\Payments\PaymentSettingsService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PaymentSettingsAdminController extends Controller
{
    public function __construct(
        private readonly PaymentSettingsService $settings,
        private readonly PaymentProviderReadinessService $readiness,
    ) {}

    public function show(): JsonResponse
    {
        return ApiResponse::data($this->settings->overview());
    }

    /** PAY-LIVE-1 — MOCKED / CONFIGURED / AUTHORIZED / LIVE_VERIFIED (never secrets). */
    public function readiness(): JsonResponse
    {
        return ApiResponse::data($this->readiness->report());
    }

    public function update(Request $request): JsonResponse
    {
        $data = $request->validate([
            'methods' => ['required', 'array'],
            'methods.cod' => ['sometimes', 'boolean'],
            'methods.sslcommerz' => ['sometimes', 'boolean'],
            'methods.bkash' => ['sometimes', 'boolean'],
        ]);

        $updated = $this->settings->updateToggles($data['methods'], $request->user());
        $overview = $this->settings->overview();

        return ApiResponse::data(array_merge($overview, $updated));
    }
}
