<?php

namespace App\Http\Controllers\Api\V1\Cms;

use App\Http\Controllers\Controller;
use App\Models\CmsMediaAsset;
use App\Models\CmsMediaUsage;
use App\Services\Cms\CmsMediaLibraryService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class CmsMediaController extends Controller
{
    public function __construct(
        private readonly CmsMediaLibraryService $media,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $paginator = $this->media->list($request->query());
        $paginator->through(fn (CmsMediaAsset $asset) => $this->serialize($asset));

        return ApiResponse::data($paginator);
    }

    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'file' => ['required', 'file'],
            'alt_text' => ['nullable', 'string', 'max:255'],
        ]);

        $asset = $this->media->upload($request->file('file'), $request->user(), $request->input('alt_text'));

        return ApiResponse::data($this->serialize($asset), 201);
    }

    public function update(Request $request, CmsMediaAsset $mediaAsset): JsonResponse
    {
        $data = $request->validate([
            'alt_text' => ['nullable', 'string', 'max:255'],
            'focal_point' => ['nullable', 'array'],
            'meta' => ['nullable', 'array'],
        ]);

        return ApiResponse::data($this->serialize($this->media->updateMeta($mediaAsset, $data, $request->user())));
    }

    public function destroy(Request $request, CmsMediaAsset $mediaAsset): JsonResponse
    {
        $data = $request->validate(['force' => ['nullable', 'boolean']]);
        $this->media->delete($mediaAsset, $request->user(), (bool) ($data['force'] ?? false));

        return ApiResponse::data(['deleted' => true]);
    }

    public function attach(Request $request, CmsMediaAsset $mediaAsset): JsonResponse
    {
        $data = $request->validate([
            'usable_type' => ['required', 'string', 'max:64'],
            'usable_id' => ['required', 'integer'],
            'field_key' => ['nullable', 'string', 'max:64'],
        ]);

        return ApiResponse::data($this->media->attachUsage(
            $mediaAsset,
            $data['usable_type'],
            (int) $data['usable_id'],
            $data['field_key'] ?? 'image',
            $request->user(),
        ), 201);
    }

    public function detach(Request $request, CmsMediaUsage $mediaUsage): JsonResponse
    {
        $this->media->detachUsage($mediaUsage, $request->user());

        return ApiResponse::data(['detached' => true]);
    }

    /**
     * @return array<string, mixed>
     */
    private function serialize(CmsMediaAsset $asset): array
    {
        return array_merge($asset->toArray(), [
            'url' => Storage::disk($asset->disk)->url($asset->path),
        ]);
    }
}
