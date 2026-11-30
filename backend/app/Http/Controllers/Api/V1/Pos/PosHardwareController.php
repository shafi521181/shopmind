<?php

namespace App\Http\Controllers\Api\V1\Pos;

use App\Http\Controllers\Controller;
use App\Services\Pos\PosHardwareReadinessService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

class PosHardwareController extends Controller
{
    public function __construct(
        private readonly PosHardwareReadinessService $hardware,
    ) {}

    public function readiness(): JsonResponse
    {
        return ApiResponse::data($this->hardware->report());
    }

    /**
     * Simulated cash-drawer pulse — never opens physical hardware.
     */
    public function simulateDrawer(): JsonResponse
    {
        return ApiResponse::data($this->hardware->simulateCashDrawerPulse());
    }
}
