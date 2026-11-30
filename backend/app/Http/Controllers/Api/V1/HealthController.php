<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class HealthController extends Controller
{
    /**
     * Liveness — no infrastructure driver details.
     */
    public function health(): JsonResponse
    {
        return response()->json([
            'data' => [
                'service' => 'shopmind-ai-api',
                'status' => 'ok',
                'version' => 'v1',
                'timestamp' => now()->toIso8601String(),
            ],
        ]);
    }

    /**
     * Readiness — dependency OK/unavailable only (no hosts, credentials, or driver names).
     */
    public function ready(): JsonResponse
    {
        $database = 'ok';

        try {
            DB::select('select 1');
        } catch (\Throwable) {
            $database = 'unavailable';
        }

        $ready = $database === 'ok';

        return response()->json([
            'data' => [
                'service' => 'shopmind-ai-api',
                'status' => $ready ? 'ready' : 'not_ready',
                'version' => 'v1',
                'timestamp' => now()->toIso8601String(),
                'checks' => [
                    'database' => $database,
                ],
            ],
        ], $ready ? 200 : 503);
    }
}
