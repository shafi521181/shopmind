<?php

namespace App\Http\Controllers\Api\V1\Cms;

use App\Http\Controllers\Controller;
use App\Models\CmsPublicationSchedule;
use App\Services\Cms\CmsPublicationScheduleService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CmsScheduleController extends Controller
{
    public function __construct(
        private readonly CmsPublicationScheduleService $schedules,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $query = CmsPublicationSchedule::query()->latest('scheduled_for');
        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }
        if ($type = $request->query('schedulable_type')) {
            $query->where('schedulable_type', $type);
        }

        return ApiResponse::data($query->paginate(40));
    }

    public function cancel(Request $request, CmsPublicationSchedule $publicationSchedule): JsonResponse
    {
        return ApiResponse::data($this->schedules->cancel($publicationSchedule, $request->user()));
    }

    public function processDue(Request $request): JsonResponse
    {
        return ApiResponse::data($this->schedules->processDue());
    }
}
