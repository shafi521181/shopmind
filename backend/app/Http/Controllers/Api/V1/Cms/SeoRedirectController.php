<?php

namespace App\Http\Controllers\Api\V1\Cms;

use App\Http\Controllers\Controller;
use App\Models\SeoRedirect;
use App\Services\Cms\SeoService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SeoRedirectController extends Controller
{
    public function __construct(
        private readonly SeoService $seo,
    ) {}

    public function index(Request $request): JsonResponse
    {
        return ApiResponse::data($this->seo->listRedirects($request->query()));
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'from_path' => ['required', 'string', 'max:500'],
            'to_path' => ['required', 'string', 'max:500'],
            'status_code' => ['nullable', 'integer', 'in:301,302'],
            'is_active' => ['nullable', 'boolean'],
            'note' => ['nullable', 'string', 'max:255'],
        ]);

        return ApiResponse::data($this->seo->createRedirect($data, $request->user()), 201);
    }

    public function update(Request $request, SeoRedirect $seoRedirect): JsonResponse
    {
        $data = $request->validate([
            'from_path' => ['sometimes', 'string', 'max:500'],
            'to_path' => ['sometimes', 'string', 'max:500'],
            'status_code' => ['sometimes', 'integer', 'in:301,302'],
            'is_active' => ['sometimes', 'boolean'],
            'note' => ['nullable', 'string', 'max:255'],
        ]);

        return ApiResponse::data($this->seo->updateRedirect($seoRedirect, $data));
    }

    public function destroy(SeoRedirect $seoRedirect): JsonResponse
    {
        $seoRedirect->delete();

        return ApiResponse::data(['deleted' => true]);
    }

    public function resolve(Request $request): JsonResponse
    {
        $data = $request->validate(['path' => ['required', 'string', 'max:500']]);
        $redirect = $this->seo->resolve($data['path']);

        return ApiResponse::data($redirect);
    }

    public function audit(): JsonResponse
    {
        return ApiResponse::data($this->seo->metadataAudit());
    }

    public function publicSettings(): JsonResponse
    {
        $rows = \App\Models\Setting::query()
            ->where(function ($q): void {
                $q->where('group', 'seo')
                    ->orWhere(function ($q2): void {
                        $q2->where('group', 'store')->whereIn('key', ['name', 'logo_url']);
                    });
            })
            ->get()
            ->mapWithKeys(fn (\App\Models\Setting $s) => [$s->group.'.'.$s->key => $s->value]);

        return ApiResponse::data([
            'store_name' => $rows->get('store.name', config('app.name', 'ShopMind AI')),
            'store_logo_url' => $rows->get('store.logo_url'),
            'default_title' => $rows->get('seo.default_title'),
            'default_description' => $rows->get('seo.default_description'),
            'robots_policy' => $rows->get('seo.robots_policy', 'index,follow'),
            'sitemap_enabled' => filter_var($rows->get('seo.sitemap_enabled', true), FILTER_VALIDATE_BOOLEAN),
            'og_default_image' => $rows->get('seo.og_default_image'),
        ]);
    }
}
