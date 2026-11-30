<?php

namespace App\Http\Controllers\Api\V1\Cms;

use App\Http\Controllers\Controller;
use App\Models\CmsGlobalSection;
use App\Models\CmsPage;
use App\Models\CmsSection;
use App\Services\Cms\CmsGlobalSectionService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CmsGlobalSectionController extends Controller
{
    public function __construct(
        private readonly CmsGlobalSectionService $globals,
    ) {}

    public function index(Request $request): JsonResponse
    {
        return ApiResponse::data($this->globals->list($request->query()));
    }

    public function show(CmsGlobalSection $globalSection): JsonResponse
    {
        return ApiResponse::data($this->globals->show($globalSection));
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'key' => ['required', 'string', 'max:64', 'unique:cms_global_sections,key'],
            'type' => ['required', 'string', 'max:64'],
            'content' => ['nullable', 'array'],
            'locale' => ['nullable', 'in:en,bn'],
            'layout_variant' => ['nullable', 'string', 'max:64'],
            'layout' => ['nullable', 'array'],
            'style' => ['nullable', 'array'],
            'data_source' => ['nullable', 'array'],
            'visibility' => ['nullable', 'array'],
            'is_enabled' => ['nullable', 'boolean'],
            'schema_version' => ['nullable', 'integer', 'min:1'],
        ]);

        return ApiResponse::data($this->globals->create($data, $request->user()), 201);
    }

    public function update(Request $request, CmsGlobalSection $globalSection): JsonResponse
    {
        $data = $request->validate([
            'type' => ['sometimes', 'string', 'max:64'],
            'content' => ['sometimes', 'array'],
            'locale' => ['nullable', 'in:en,bn'],
            'layout_variant' => ['nullable', 'string', 'max:64'],
            'layout' => ['nullable', 'array'],
            'style' => ['nullable', 'array'],
            'data_source' => ['nullable', 'array'],
            'visibility' => ['nullable', 'array'],
            'is_enabled' => ['nullable', 'boolean'],
            'schema_version' => ['nullable', 'integer', 'min:1'],
            'sync_linked_drafts' => ['nullable', 'boolean'],
        ]);

        return ApiResponse::data($this->globals->update($globalSection, $data, $request->user()));
    }

    public function archive(Request $request, CmsGlobalSection $globalSection): JsonResponse
    {
        $data = $request->validate(['force' => ['nullable', 'boolean']]);

        return ApiResponse::data($this->globals->archive($globalSection, $request->user(), (bool) ($data['force'] ?? false)));
    }

    public function attach(Request $request, CmsGlobalSection $globalSection): JsonResponse
    {
        $data = $request->validate([
            'page_id' => ['required', 'integer', 'exists:cms_pages,id'],
            'key' => ['required', 'string', 'max:64'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
        ]);

        $page = CmsPage::query()->findOrFail($data['page_id']);

        return ApiResponse::data($this->globals->attachToPage(
            $page,
            $globalSection,
            $data['key'],
            (int) ($data['sort_order'] ?? 0),
            $request->user(),
        ), 201);
    }

    public function detach(Request $request, CmsSection $section): JsonResponse
    {
        return ApiResponse::data($this->globals->detachAsLocalCopy($section, $request->user()));
    }

    public function publish(Request $request, CmsGlobalSection $globalSection): JsonResponse
    {
        return ApiResponse::data($this->globals->publish($globalSection, $request->user()));
    }

    public function publicIndex(Request $request): JsonResponse
    {
        $locale = is_string($request->query('locale')) ? (string) $request->query('locale') : 'en';

        return ApiResponse::data($this->globals->publicPublished($locale));
    }
}
