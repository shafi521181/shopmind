<?php

namespace App\Http\Controllers\Api\V1\Crm;

use App\Http\Controllers\Controller;
use App\Services\Crm\CrmChannelReadinessService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

class CrmChannelReadinessController extends Controller
{
    public function __construct(
        private readonly CrmChannelReadinessService $readiness,
    ) {}

    public function __invoke(): JsonResponse
    {
        return ApiResponse::data($this->readiness->report());
    }
}
