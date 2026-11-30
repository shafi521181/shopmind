<?php

namespace App\Http\Controllers\Api\V1\Mail;

use App\Http\Controllers\Controller;
use App\Services\Mail\MailReadinessService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

class MailReadinessController extends Controller
{
    public function __construct(
        private readonly MailReadinessService $readiness,
    ) {}

    public function __invoke(): JsonResponse
    {
        return ApiResponse::data($this->readiness->report());
    }
}
