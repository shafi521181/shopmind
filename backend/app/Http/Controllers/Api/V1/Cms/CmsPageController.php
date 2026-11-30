<?php

namespace App\Http\Controllers\Api\V1\Cms;

use App\Exceptions\DomainException;
use App\Http\Controllers\Controller;
use App\Models\CmsPage;
use App\Models\CmsSection;
use App\Services\Cms\CmsPageService;
use App\Services\Cms\CmsPreviewService;
use App\Services\Cms\CmsPublicationScheduleService;
use App\Services\Cms\CmsRevisionService;
use App\Services\Cms\SectionRegistry;
use App\Services\Cms\SeoService;
use App\Support\ApiResponse;
use App\Support\ImageReferenceRules;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CmsPageController extends Controller
{
    public function __construct(
        private readonly CmsPageService $pages,
        private readonly CmsRevisionService $revisions,
        private readonly SeoService $seo,
        private readonly SectionRegistry $registry,
        private readonly CmsPreviewService $previews,
        private readonly CmsPublicationScheduleService $schedules,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $query = CmsPage::query()->withCount('sections');

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }
        if ($workflow = $request->query('workflow_status')) {
            $query->where('workflow_status', $workflow);
        }
        if ($locale = $request->query('locale')) {
            $query->where('locale', $locale);
        }
        if ($template = $request->query('template')) {
            $query->where('template', $template);
        }
        if ($q = $request->query('q')) {
            $query->where(function ($b) use ($q) {
                $b->where('title', 'like', "%{$q}%")
                    ->orWhere('slug', 'like', "%{$q}%")
                    ->orWhere('seo_title', 'like', "%{$q}%");
            });
        }
        if ($request->boolean('archived_only')) {
            $query->whereNotNull('archived_at');
        } elseif (! $request->boolean('include_archived')) {
            $query->whereNull('archived_at');
        }

        $sort = (string) $request->query('sort', 'id');
        $dir = strtolower((string) $request->query('dir', 'desc')) === 'asc' ? 'asc' : 'desc';
        $allowed = [
            'id' => 'id',
            'title' => 'title',
            'updated_at' => 'updated_at',
            'created_at' => 'created_at',
            'status' => 'status',
        ];
        $column = $allowed[$sort] ?? 'id';
        $query->orderBy($column, $dir)->orderByDesc('id');

        $perPage = min(max((int) $request->query('per_page', 25), 1), 100);
        $page = max((int) $request->query('page', 1), 1);

        return ApiResponse::data($query->paginate($perPage, ['*'], 'page', $page));
    }

    public function show(CmsPage $page): JsonResponse
    {
        return ApiResponse::data([
            'page' => $page->load(['sections.globalSection', 'creator', 'updater', 'publisher', 'reviewer']),
            'seo' => $this->seo->metadataForPage($page),
            'schedules' => $this->schedules->listFor('page', $page->id),
        ]);
    }

    public function publicShow(Request $request, string $slug): JsonResponse
    {
        $locale = $request->query('locale', config('shopmind.cms.default_locale', 'en'));
        $device = $request->query('device');
        $page = $this->pages->publicBySlug($slug, $locale, is_string($device) ? $device : null);

        return ApiResponse::data([
            'page' => $page,
            'seo' => $this->seo->metadataForPage($page),
        ]);
    }

    public function homepage(Request $request): JsonResponse
    {
        $locale = $request->query('locale', config('shopmind.cms.default_locale', 'en'));
        $device = $request->query('device');

        try {
            $page = $this->pages->publicBySlug(
                'home',
                is_string($locale) ? $locale : 'en',
                is_string($device) ? $device : null
            );
        } catch (\App\Exceptions\DomainException $e) {
            return ApiResponse::data([
                'page' => null,
                'sections' => [],
                'seo' => null,
                'message' => 'Homepage not published',
            ]);
        }

        return ApiResponse::data([
            'page' => $page,
            'sections' => $page->sections,
            'seo' => $this->seo->metadataForPage($page),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:200'],
            'slug' => ['nullable', 'string', 'max:200'],
            'locale' => ['nullable', 'in:en,bn'],
            'template' => ['nullable', 'string', 'max:64'],
            'seo_title' => ['nullable', 'string', 'max:200'],
            'seo_description' => ['nullable', 'string', 'max:500'],
            'seo_keywords' => ['nullable', 'string', 'max:255'],
            'canonical_url' => ['nullable', 'string', 'max:500'],
            'og_image_path' => ImageReferenceRules::rules(500),
            'noindex' => ['nullable', 'boolean'],
            'meta' => ['nullable', 'array'],
            'translation_group' => ['nullable', 'string', 'max:64'],
        ]);

        return ApiResponse::data($this->pages->create($data, $request->user()), 201);
    }

    public function update(Request $request, CmsPage $page): JsonResponse
    {
        $data = $request->validate([
            'title' => ['sometimes', 'string', 'max:200'],
            'slug' => ['sometimes', 'string', 'max:200'],
            'locale' => ['sometimes', 'in:en,bn'],
            'template' => ['nullable', 'string', 'max:64'],
            'seo_title' => ['nullable', 'string', 'max:200'],
            'seo_description' => ['nullable', 'string', 'max:500'],
            'seo_keywords' => ['nullable', 'string', 'max:255'],
            'canonical_url' => ['nullable', 'string', 'max:500'],
            'og_image_path' => ImageReferenceRules::rules(500),
            'noindex' => ['nullable', 'boolean'],
            'meta' => ['nullable', 'array'],
            'lock_version' => ['nullable', 'integer', 'min:1'],
        ]);

        return ApiResponse::data($this->pages->update($page, $data, $request->user()));
    }

    public function duplicate(Request $request, CmsPage $page): JsonResponse
    {
        return ApiResponse::data($this->pages->duplicate($page, $request->user()), 201);
    }

    public function archive(Request $request, CmsPage $page): JsonResponse
    {
        return ApiResponse::data($this->pages->archive($page, $request->user()));
    }

    public function restore(Request $request, CmsPage $page): JsonResponse
    {
        return ApiResponse::data($this->pages->restoreFromArchive($page, $request->user()));
    }

    public function upsertSection(Request $request, CmsPage $page): JsonResponse
    {
        $data = $request->validate([
            'key' => ['required', 'string', 'max:64'],
            'type' => ['required', 'string', 'max:64'],
            'content' => ['required', 'array'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'is_homepage' => ['nullable', 'boolean'],
            'is_enabled' => ['nullable', 'boolean'],
            'visibility' => ['nullable', 'array'],
            'layout_variant' => ['nullable', 'string', 'max:64'],
            'layout' => ['nullable', 'array'],
            'style' => ['nullable', 'array'],
            'data_source' => ['nullable', 'array'],
            'schema_version' => ['nullable', 'integer', 'min:1'],
            'global_section_id' => ['nullable', 'integer', 'exists:cms_global_sections,id'],
            'lock_version' => ['nullable', 'integer', 'min:1'],
        ]);

        if (isset($data['lock_version']) && (int) $data['lock_version'] !== (int) $page->lock_version) {
            return response()->json([
                'message' => 'Page was modified by another editor.',
                'code' => 'cms_version_conflict',
            ], 409);
        }

        return ApiResponse::data($this->pages->upsertSection(
            $page,
            $data['key'],
            $data['type'],
            $data['content'],
            (int) ($data['sort_order'] ?? 0),
            (bool) ($data['is_homepage'] ?? false),
            [
                'is_enabled' => $data['is_enabled'] ?? true,
                'visibility' => $data['visibility'] ?? null,
                'layout_variant' => $data['layout_variant'] ?? null,
                'layout' => $data['layout'] ?? null,
                'style' => $data['style'] ?? null,
                'data_source' => $data['data_source'] ?? null,
                'schema_version' => $data['schema_version'] ?? null,
                'global_section_id' => $data['global_section_id'] ?? null,
            ],
            $request->user(),
        ));
    }

    public function listSections(CmsPage $page): JsonResponse
    {
        return ApiResponse::data($page->sections()->with('globalSection')->orderBy('sort_order')->get());
    }

    public function reorderSections(Request $request, CmsPage $page): JsonResponse
    {
        $data = $request->validate([
            'sections' => ['required', 'array', 'min:1'],
            'sections.*.id' => ['nullable', 'integer'],
            'sections.*.key' => ['nullable', 'string'],
            'sections.*.sort_order' => ['required', 'integer', 'min:0'],
            'lock_version' => ['nullable', 'integer', 'min:1'],
        ]);

        if (isset($data['lock_version']) && (int) $data['lock_version'] !== (int) $page->lock_version) {
            return response()->json([
                'message' => 'Page was modified by another editor.',
                'code' => 'cms_version_conflict',
            ], 409);
        }

        return ApiResponse::data($this->pages->reorderSections($page, $data['sections'], $request->user()));
    }

    public function batchSections(Request $request, CmsPage $page): JsonResponse
    {
        $data = $request->validate([
            'sections' => ['required', 'array'],
            'sections.*.key' => ['required', 'string', 'max:64'],
            'sections.*.type' => ['required', 'string', 'max:64'],
            'sections.*.content' => ['nullable', 'array'],
            'sections.*.sort_order' => ['nullable', 'integer', 'min:0'],
            'sections.*.is_homepage' => ['nullable', 'boolean'],
            'sections.*.is_enabled' => ['nullable', 'boolean'],
            'sections.*.visibility' => ['nullable', 'array'],
            'sections.*.layout_variant' => ['nullable', 'string', 'max:64'],
            'sections.*.layout' => ['nullable', 'array'],
            'sections.*.style' => ['nullable', 'array'],
            'sections.*.data_source' => ['nullable', 'array'],
            'sections.*.schema_version' => ['nullable', 'integer', 'min:1'],
            'sections.*.global_section_id' => ['nullable', 'integer', 'exists:cms_global_sections,id'],
            'lock_version' => ['nullable', 'integer', 'min:1'],
        ]);

        if (isset($data['lock_version']) && (int) $data['lock_version'] !== (int) $page->lock_version) {
            return response()->json([
                'message' => 'Page was modified by another editor.',
                'code' => 'cms_version_conflict',
            ], 409);
        }

        return ApiResponse::data($this->pages->syncDraftSections($page, $data['sections'], $request->user()));
    }

    public function updateSection(Request $request, CmsPage $page, CmsSection $section): JsonResponse
    {
        if ((int) $section->cms_page_id !== (int) $page->id) {
            return response()->json(['message' => 'Section not on this page.', 'code' => 'section_ownership'], 404);
        }

        $data = $request->validate([
            'type' => ['sometimes', 'string', 'max:64'],
            'content' => ['sometimes', 'array'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'is_homepage' => ['nullable', 'boolean'],
            'is_enabled' => ['nullable', 'boolean'],
            'visibility' => ['nullable', 'array'],
            'layout_variant' => ['nullable', 'string', 'max:64'],
            'layout' => ['nullable', 'array'],
            'style' => ['nullable', 'array'],
            'data_source' => ['nullable', 'array'],
            'global_section_id' => ['nullable', 'integer', 'exists:cms_global_sections,id'],
        ]);

        return ApiResponse::data($this->pages->upsertSection(
            $page,
            $section->key,
            $data['type'] ?? $section->type,
            $data['content'] ?? ($section->content ?? []),
            (int) ($data['sort_order'] ?? $section->sort_order),
            (bool) ($data['is_homepage'] ?? $section->is_homepage),
            [
                'is_enabled' => $data['is_enabled'] ?? $section->is_enabled,
                'visibility' => $data['visibility'] ?? $section->visibility,
                'layout_variant' => $data['layout_variant'] ?? $section->layout_variant,
                'layout' => $data['layout'] ?? $section->layout,
                'style' => $data['style'] ?? $section->style,
                'data_source' => $data['data_source'] ?? $section->data_source,
                'global_section_id' => array_key_exists('global_section_id', $data)
                    ? $data['global_section_id']
                    : $section->global_section_id,
            ],
            $request->user(),
        ));
    }

    public function enableSection(Request $request, CmsPage $page, CmsSection $section): JsonResponse
    {
        $this->assertSectionOwnership($page, $section);
        $data = $request->validate(['is_enabled' => ['required', 'boolean']]);

        return ApiResponse::data($this->pages->setSectionEnabled($section, (bool) $data['is_enabled'], $request->user()));
    }

    public function visibilitySection(Request $request, CmsPage $page, CmsSection $section): JsonResponse
    {
        $this->assertSectionOwnership($page, $section);
        $data = $request->validate([
            'visibility' => ['required', 'array'],
            'visibility.desktop' => ['nullable', 'boolean'],
            'visibility.mobile' => ['nullable', 'boolean'],
        ]);

        return ApiResponse::data($this->pages->updateSectionVisibility($section, $data['visibility'], $request->user()));
    }

    public function duplicateSection(Request $request, CmsPage $page, CmsSection $section): JsonResponse
    {
        $this->assertSectionOwnership($page, $section);

        return ApiResponse::data($this->pages->duplicateSection($section, $request->user()), 201);
    }

    public function deleteSection(Request $request, CmsPage $page, CmsSection $section): JsonResponse
    {
        $this->assertSectionOwnership($page, $section);
        $this->pages->deleteSection($section, $request->user());

        return ApiResponse::data(['deleted' => true]);
    }

    public function submit(CmsPage $page): JsonResponse
    {
        return ApiResponse::data($this->pages->submitForReview($page));
    }

    public function reject(Request $request, CmsPage $page): JsonResponse
    {
        $data = $request->validate(['reason' => ['nullable', 'string', 'max:500']]);

        return ApiResponse::data($this->pages->reject($page, $request->user(), $data['reason'] ?? null));
    }

    public function approve(Request $request, CmsPage $page): JsonResponse
    {
        return ApiResponse::data($this->pages->approve($page, $request->user()));
    }

    public function publish(Request $request, CmsPage $page): JsonResponse
    {
        $data = $request->validate([
            'publish_at' => ['nullable', 'date'],
        ]);

        $at = isset($data['publish_at']) ? Carbon::parse($data['publish_at'], config('shopmind.cms.timezone', 'Asia/Dhaka')) : null;

        return ApiResponse::data($this->pages->publish($page, $request->user(), $at));
    }

    public function cancelSchedule(Request $request, CmsPage $page): JsonResponse
    {
        return ApiResponse::data($this->pages->cancelSchedule($page, $request->user()));
    }

    public function revisions(CmsPage $page): JsonResponse
    {
        return ApiResponse::data($this->revisions->history('page', $page->id));
    }

    public function compareRevisions(Request $request, CmsPage $page): JsonResponse
    {
        $data = $request->validate([
            'left' => ['required', 'integer', 'min:1'],
            'right' => ['required', 'integer', 'min:1'],
        ]);

        return ApiResponse::data($this->pages->compareRevisions($page, (int) $data['left'], (int) $data['right']));
    }

    public function rollback(Request $request, CmsPage $page): JsonResponse
    {
        $data = $request->validate(['version' => ['required', 'integer', 'min:1']]);

        return ApiResponse::data($this->pages->rollback($page, (int) $data['version'], $request->user()));
    }

    public function issuePreview(Request $request, CmsPage $page): JsonResponse
    {
        $data = $request->validate([
            'locale' => ['nullable', 'in:en,bn'],
            'device' => ['nullable', 'in:desktop,mobile'],
            'revision_version' => ['nullable', 'integer', 'min:1'],
            'ttl_minutes' => ['nullable', 'integer', 'min:5', 'max:120'],
        ]);

        $issued = $this->previews->issueToken(
            $page,
            $request->user(),
            $data['locale'] ?? $page->locale,
            $data['device'] ?? 'desktop',
            isset($data['revision_version']) ? (int) $data['revision_version'] : null,
            isset($data['ttl_minutes']) ? (int) $data['ttl_minutes'] : null,
        );

        return ApiResponse::data([
            'token' => $issued['token'],
            'expires_at' => $issued['expires_at'],
            'preview_path' => '/preview/cms?token='.$issued['token'],
        ], 201);
    }

    public function publicPreview(Request $request): JsonResponse
    {
        $data = $request->validate(['token' => ['required', 'string', 'min:20']]);

        return ApiResponse::data($this->previews->previewPayload($data['token']));
    }

    public function sectionSchemas(): JsonResponse
    {
        $defs = collect($this->registry->all())->map(function (array $def, string $type) {
            return array_merge(['type' => $type], $def);
        })->values();

        return ApiResponse::data($defs);
    }

    private function assertSectionOwnership(CmsPage $page, CmsSection $section): void
    {
        if ((int) $section->cms_page_id !== (int) $page->id) {
            throw new DomainException('Section not on this page.', 404, 'section_ownership');
        }
    }
}
