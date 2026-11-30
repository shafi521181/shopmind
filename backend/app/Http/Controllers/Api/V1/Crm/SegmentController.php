<?php

namespace App\Http\Controllers\Api\V1\Crm;

use App\Http\Controllers\Controller;
use App\Models\CustomerSegment;
use App\Models\User;
use App\Services\Crm\SegmentationService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SegmentController extends Controller
{
    public function __construct(
        private readonly SegmentationService $segments,
    ) {}

    public function index(): JsonResponse
    {
        return ApiResponse::data(CustomerSegment::query()->latest('id')->get());
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'code' => ['nullable', 'string', 'max:64'],
            'description' => ['nullable', 'string'],
            'rules' => ['required', 'array'],
            'is_dynamic' => ['nullable', 'boolean'],
        ]);

        return ApiResponse::data($this->segments->create($data), 201);
    }

    public function evaluate(CustomerSegment $segment): JsonResponse
    {
        return ApiResponse::data($this->segments->evaluate($segment));
    }

    public function addMember(Request $request, CustomerSegment $segment): JsonResponse
    {
        $data = $request->validate([
            'user_id' => ['required', 'integer', 'exists:users,id'],
        ]);

        $user = User::query()->findOrFail($data['user_id']);

        return ApiResponse::data($this->segments->addManual($segment, $user), 201);
    }
}
