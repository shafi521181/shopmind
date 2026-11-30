<?php

namespace App\Http\Controllers\Api\V1\Cms;

use App\Http\Controllers\Controller;
use App\Models\CmsFormDefinition;
use App\Models\CmsFormSubmission;
use App\Services\Cms\CmsFormService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CmsFormController extends Controller
{
    public function __construct(
        private readonly CmsFormService $forms,
    ) {}

    public function index(): JsonResponse
    {
        return ApiResponse::data($this->forms->listDefinitions());
    }

    public function show(string $key): JsonResponse
    {
        return ApiResponse::data($this->forms->getByKey($key));
    }

    public function upsert(Request $request): JsonResponse
    {
        $data = $request->validate([
            'key' => ['required', 'string', 'max:64'],
            'name' => ['required', 'string', 'max:120'],
            'locale' => ['nullable', 'in:en,bn'],
            'fields' => ['required', 'array', 'min:1'],
            'settings' => ['nullable', 'array'],
            'is_enabled' => ['nullable', 'boolean'],
        ]);

        return ApiResponse::data($this->forms->upsertDefinition($data, $request->user()));
    }

    public function submissions(CmsFormDefinition $formDefinition): JsonResponse
    {
        return ApiResponse::data($this->forms->listSubmissions($formDefinition));
    }

    public function markHandled(Request $request, CmsFormSubmission $formSubmission): JsonResponse
    {
        $data = $request->validate([
            'status' => ['nullable', 'string', 'max:32'],
        ]);

        return ApiResponse::data($this->forms->markHandled(
            $formSubmission,
            $request->user(),
            $data['status'] ?? 'handled',
        ));
    }

    public function publicSubmit(Request $request, string $key): JsonResponse
    {
        $data = $request->validate([
            'payload' => ['required', 'array'],
            'source_page' => ['nullable', 'string', 'max:200'],
        ]);

        $submission = $this->forms->publicSubmit(
            $key,
            $data['payload'],
            $request->ip(),
            $data['source_page'] ?? null,
        );

        return ApiResponse::data(['id' => $submission->id, 'status' => $submission->status], 201);
    }
}
