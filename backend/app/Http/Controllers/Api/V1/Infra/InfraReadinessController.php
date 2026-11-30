<?php

namespace App\Http\Controllers\Api\V1\Infra;

use App\Http\Controllers\Controller;
use App\Services\Infra\InfraReadinessService;
use App\Services\Infra\StagingDeployReadinessService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

class InfraReadinessController extends Controller
{
    public function __construct(
        private readonly InfraReadinessService $readiness,
        private readonly StagingDeployReadinessService $staging,
    ) {}

    public function __invoke(): JsonResponse
    {
        return ApiResponse::data($this->readiness->report());
    }

    /** INFRA-DEPLOY-VERIFY — staging posture (never claims STAGING_VERIFIED). */
    public function staging(): JsonResponse
    {
        return ApiResponse::data($this->staging->report());
    }
}
