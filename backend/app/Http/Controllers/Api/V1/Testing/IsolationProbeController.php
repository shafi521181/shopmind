<?php

namespace App\Http\Controllers\Api\V1\Testing;

use App\Http\Controllers\Controller;
use App\Services\Testing\CommerceIsolationService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

/**
 * STAGING-DB-1 — server-side isolation probe for Playwright fail-closed guards.
 * Disabled by default. Never returns credentials.
 */
class IsolationProbeController extends Controller
{
    public function __construct(
        private readonly CommerceIsolationService $isolation,
    ) {}

    public function __invoke(): JsonResponse
    {
        if (! (bool) config('shopmind.commerce_isolation.probe_enabled', false)) {
            return response()->json([
                'message' => 'Commerce isolation probe is disabled. Enable only on isolated browser-commerce API processes.',
                'error' => [
                    'code' => 'isolation_probe_disabled',
                ],
            ], 404);
        }

        $report = $this->isolation->diagnose();

        return ApiResponse::data([
            'isolated' => $report['isolated'],
            'app_env' => $report['app_env'],
            'database_name' => $report['database_name'],
            'database_allowed' => $report['database_allowed'],
            'database_forbidden' => $report['database_forbidden'],
            'live_flags_disabled' => $report['live_flags_disabled'],
            'live_flags' => $report['live_flags'],
            'reasons' => $report['reasons'],
            'mutating_allowed' => $report['isolated'],
            'secrets_note' => $report['secrets_note'],
        ]);
    }
}
