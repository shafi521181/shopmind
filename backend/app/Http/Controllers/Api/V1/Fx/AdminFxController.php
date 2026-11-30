<?php

namespace App\Http\Controllers\Api\V1\Fx;

use App\Http\Controllers\Controller;
use App\Services\Audit\AuditLogger;
use App\Services\Fx\CurrencyConversionService;
use App\Services\Fx\LocalMockExchangeRateProvider;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Throwable;

class AdminFxController extends Controller
{
    public function __construct(
        private readonly CurrencyConversionService $fx,
        private readonly LocalMockExchangeRateProvider $mock,
        private readonly AuditLogger $audit,
    ) {}

    public function show(): JsonResponse
    {
        return ApiResponse::data($this->fx->adminReadiness());
    }

    public function refresh(Request $request): JsonResponse
    {
        $data = $request->validate([
            'provider' => ['nullable', 'in:local_mock'],
            // Never accept secrets or live overrides from Admin UI.
            'api_key' => ['prohibited'],
            'api_secret' => ['prohibited'],
            'rate' => ['prohibited'],
            'rates' => ['prohibited'],
        ]);

        try {
            // FX-1 refresh always uses local mock — no real FX HTTP.
            $rows = $this->fx->syncFromProvider($this->mock);
        } catch (Throwable $e) {
            return response()->json([
                'message' => $e->getMessage(),
                'code' => 'fx_refresh_failed',
            ], 422);
        }

        $subject = $rows[0] ?? $request->user();
        if ($subject !== null) {
            $this->audit->record(
                action: 'fx.rates.refreshed',
                subject: $subject,
                before: null,
                after: [
                    'provider' => 'local_mock',
                    'count' => count($rows),
                    'settlement_currency' => $this->fx->settlementCurrency(),
                ],
                actor: $request->user(),
            );
        }

        return ApiResponse::data([
            ...$this->fx->adminReadiness(),
            'refreshed' => count($rows),
            'message' => 'Mock rates refreshed. Live FX accuracy remains UNVERIFIED.',
        ]);
    }
}
