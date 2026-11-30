<?php

namespace App\Http\Controllers\Api\V1\Cms;

use App\Http\Controllers\Controller;
use App\Models\CmsArticle;
use App\Services\Cms\CmsArticleService;
use App\Services\Cms\SeoService;
use App\Support\ApiResponse;
use App\Support\ImageReferenceRules;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CmsArticleController extends Controller
{
    public function __construct(
        private readonly CmsArticleService $articles,
        private readonly SeoService $seo,
    ) {}

    public function index(Request $request): JsonResponse
    {
        return ApiResponse::data($this->articles->publicList(
            $request->query('locale', 'en'),
            $request->query('type'),
        ));
    }

    public function adminIndex(Request $request): JsonResponse
    {
        $query = CmsArticle::query();
        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }
        if ($type = $request->query('type')) {
            $query->where('type', $type);
        }
        if ($locale = $request->query('locale')) {
            $query->where('locale', $locale);
        }
        if ($q = $request->query('q')) {
            $query->where(function ($builder) use ($q): void {
                $builder->where('title', 'like', '%'.$q.'%')
                    ->orWhere('slug', 'like', '%'.$q.'%');
            });
        }

        $sort = (string) $request->query('sort', 'id');
        $dir = strtolower((string) $request->query('dir', 'desc')) === 'asc' ? 'asc' : 'desc';
        $allowed = [
            'id' => 'id',
            'title' => 'title',
            'created_at' => 'created_at',
            'updated_at' => 'updated_at',
            'status' => 'status',
        ];
        $column = $allowed[$sort] ?? 'id';
        $query->orderBy($column, $dir)->orderByDesc('id');

        $perPage = min(max((int) $request->query('per_page', 25), 1), 100);
        $page = max((int) $request->query('page', 1), 1);
        static $columns = null;
        $columns ??= array_values(array_diff(
            \Illuminate\Support\Facades\Schema::getColumnListing('cms_articles'),
            ['body']
        ));

        return ApiResponse::data($query->paginate($perPage, $columns, 'page', $page));
    }

    public function adminShow(CmsArticle $article): JsonResponse
    {
        return ApiResponse::data([
            'article' => $article,
            'seo' => $this->seo->metadataForArticle($article),
        ]);
    }

    public function show(Request $request, string $slug): JsonResponse
    {
        $article = $this->articles->publicBySlug($slug, $request->query('locale', 'en'));

        return ApiResponse::data([
            'article' => $article,
            'seo' => $this->seo->metadataForArticle($article),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:200'],
            'slug' => ['nullable', 'string', 'max:200'],
            'locale' => ['nullable', 'in:en,bn'],
            'type' => ['nullable', 'in:blog,buying_guide,editorial'],
            'excerpt' => ['nullable', 'string'],
            'body' => ['nullable', 'string'],
            'hero_image_path' => ImageReferenceRules::rules(500),
            'media_refs' => ['nullable', 'array'],
            'seo_title' => ['nullable', 'string', 'max:200'],
            'seo_description' => ['nullable', 'string', 'max:500'],
            'seo_keywords' => ['nullable', 'string', 'max:255'],
            'canonical_url' => ['nullable', 'string', 'max:500'],
            'og_image_path' => ImageReferenceRules::rules(500),
            'noindex' => ['nullable', 'boolean'],
        ]);

        return ApiResponse::data($this->articles->create($data, $request->user()), 201);
    }

    public function update(Request $request, CmsArticle $article): JsonResponse
    {
        $data = $request->validate([
            'title' => ['sometimes', 'string', 'max:200'],
            'slug' => ['sometimes', 'string', 'max:200'],
            'locale' => ['sometimes', 'in:en,bn'],
            'body' => ['nullable', 'string'],
            'excerpt' => ['nullable', 'string'],
            'type' => ['nullable', 'in:blog,buying_guide,editorial'],
            'hero_image_path' => ImageReferenceRules::rules(500),
            'media_refs' => ['nullable', 'array'],
            'seo_title' => ['nullable', 'string', 'max:200'],
            'seo_description' => ['nullable', 'string', 'max:500'],
            'seo_keywords' => ['nullable', 'string', 'max:255'],
            'canonical_url' => ['nullable', 'string', 'max:500'],
            'og_image_path' => ImageReferenceRules::rules(500),
            'noindex' => ['nullable', 'boolean'],
        ]);

        return ApiResponse::data($this->articles->update($article, $data, $request->user()));
    }

    public function submit(CmsArticle $article): JsonResponse
    {
        return ApiResponse::data($this->articles->submitForReview($article));
    }

    public function approve(Request $request, CmsArticle $article): JsonResponse
    {
        return ApiResponse::data($this->articles->approve($article, $request->user()));
    }

    public function publish(Request $request, CmsArticle $article): JsonResponse
    {
        return ApiResponse::data($this->articles->publish($article, $request->user()));
    }
}
