<?php

namespace App\Services\Cms;

use App\Enums\CmsWorkflowStatus;
use App\Exceptions\DomainException;
use App\Models\CmsGlobalSection;
use App\Models\CmsPage;
use App\Models\CmsSection;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class CmsGlobalSectionService
{
    public function __construct(
        private readonly SectionRegistry $registry,
        private readonly CmsPageService $pages,
        private readonly AuditLogger $audit,
    ) {}

    /**
     * @param  array<string, mixed>  $filters
     */
    public function list(array $filters = []): LengthAwarePaginator
    {
        $query = CmsGlobalSection::query()->latest('id');
        if (! empty($filters['locale'])) {
            $query->where('locale', $filters['locale']);
        }
        if (array_key_exists('is_enabled', $filters) && $filters['is_enabled'] !== null && $filters['is_enabled'] !== '') {
            $query->where('is_enabled', filter_var($filters['is_enabled'], FILTER_VALIDATE_BOOLEAN));
        }
        if (! empty($filters['type'])) {
            $query->where('type', $this->registry->canonicalize((string) $filters['type']));
        }
        if (! empty($filters['q'])) {
            $q = (string) $filters['q'];
            $query->where(function ($builder) use ($q) {
                $builder->where('key', 'like', "%{$q}%")->orWhere('type', 'like', "%{$q}%");
            });
        }

        return $query->paginate((int) ($filters['per_page'] ?? 25));
    }

    public function show(CmsGlobalSection $global): CmsGlobalSection
    {
        return $global->load(['pageSections.page']);
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function create(array $data, User $actor): CmsGlobalSection
    {
        $validated = $this->registry->validatePayload(
            (string) $data['type'],
            (array) ($data['content'] ?? []),
            [
                'layout_variant' => $data['layout_variant'] ?? null,
                'layout' => $data['layout'] ?? null,
                'style' => $data['style'] ?? null,
                'data_source' => $data['data_source'] ?? null,
                'visibility' => $data['visibility'] ?? null,
                'is_enabled' => $data['is_enabled'] ?? true,
                'schema_version' => $data['schema_version'] ?? null,
            ],
            strict: true
        );

        $global = CmsGlobalSection::query()->create([
            'key' => $data['key'],
            'type' => $validated['type'],
            'schema_version' => $validated['schema_version'],
            'layout_variant' => $validated['layout_variant'],
            'locale' => $data['locale'] ?? config('shopmind.cms.default_locale', 'en'),
            'is_enabled' => $validated['is_enabled'],
            'content' => $validated['content'],
            'layout' => $validated['layout'],
            'style' => $validated['style'],
            'data_source' => $validated['data_source'],
            'visibility' => $validated['visibility'],
            'created_by' => $actor->id,
            'updated_by' => $actor->id,
        ]);

        $this->audit->record('cms.global_section.created', $global, null, ['key' => $global->key], $actor);

        return $global;
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function update(CmsGlobalSection $global, array $data, User $actor): CmsGlobalSection
    {
        $validated = $this->registry->validatePayload(
            (string) ($data['type'] ?? $global->type),
            (array) ($data['content'] ?? $global->content ?? []),
            [
                'layout_variant' => $data['layout_variant'] ?? $global->layout_variant,
                'layout' => $data['layout'] ?? $global->layout,
                'style' => $data['style'] ?? $global->style,
                'data_source' => $data['data_source'] ?? $global->data_source,
                'visibility' => $data['visibility'] ?? $global->visibility,
                'is_enabled' => $data['is_enabled'] ?? $global->is_enabled,
                'schema_version' => $data['schema_version'] ?? $global->schema_version,
            ],
            strict: true
        );

        $before = $global->only(['content', 'layout_variant', 'is_enabled']);
        $global->fill([
            'type' => $validated['type'],
            'schema_version' => $validated['schema_version'],
            'layout_variant' => $validated['layout_variant'],
            'is_enabled' => $validated['is_enabled'],
            'content' => $validated['content'],
            'layout' => $validated['layout'],
            'style' => $validated['style'],
            'data_source' => $validated['data_source'],
            'visibility' => $validated['visibility'],
            'updated_by' => $actor->id,
        ]);
        if (isset($data['locale'])) {
            $global->locale = $data['locale'];
        }
        $global->save();

        // Linked page sections keep the FK; published_snapshot is NOT rewritten.
        // Draft linked sections optionally refresh content when sync_linked_drafts=true.
        if (! empty($data['sync_linked_drafts'])) {
            CmsSection::query()
                ->where('global_section_id', $global->id)
                ->whereHas('page', fn ($q) => $q->where('status', '!=', 'published')
                    ->orWhere('workflow_status', '!=', CmsWorkflowStatus::Published->value))
                ->update([
                    'content' => $validated['content'],
                    'layout' => $validated['layout'],
                    'style' => $validated['style'],
                    'data_source' => $validated['data_source'],
                    'visibility' => $validated['visibility'],
                    'layout_variant' => $validated['layout_variant'],
                    'updated_by' => $actor->id,
                ]);
        }

        $this->audit->record('cms.global_section.updated', $global, $before, $global->only(['content', 'layout_variant', 'is_enabled']), $actor);

        return $global->fresh();
    }

    public function publish(CmsGlobalSection $global, User $actor): CmsGlobalSection
    {
        $global->fill([
            'status' => CmsWorkflowStatus::Published->value,
            'published_content' => $global->content,
            'published_layout' => $global->layout,
            'published_style' => $global->style,
            'published_data_source' => $global->data_source,
            'published_visibility' => $global->visibility,
            'published_layout_variant' => $global->layout_variant,
            'published_at' => now(),
            'published_by' => $actor->id,
            'updated_by' => $actor->id,
        ])->save();

        $this->audit->record('cms.global_section.published', $global, null, ['key' => $global->key], $actor);
        app(CmsStorefrontRevalidationService::class)->invalidatePaths(['/'], ['cms', 'cms-globals'], $global->key, $global->locale);

        return $global->fresh();
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function publicPublished(string $locale = 'en'): array
    {
        return CmsGlobalSection::query()
            ->where('locale', $locale)
            ->where('is_enabled', true)
            ->where('status', CmsWorkflowStatus::Published->value)
            ->orderBy('id')
            ->get()
            ->map(fn (CmsGlobalSection $g) => [
                'id' => $g->id,
                'key' => $g->key,
                'type' => $g->type,
                'locale' => $g->locale,
                'layout_variant' => $g->published_layout_variant ?? $g->layout_variant,
                'content' => $g->published_content ?? $g->content ?? [],
                'layout' => $g->published_layout ?? $g->layout,
                'style' => $g->published_style ?? $g->style,
                'data_source' => $g->published_data_source ?? $g->data_source,
                'visibility' => $g->published_visibility ?? $g->visibility ?? ['desktop' => true, 'mobile' => true],
                'published_at' => optional($g->published_at)?->toIso8601String(),
            ])
            ->values()
            ->all();
    }

    public function archive(CmsGlobalSection $global, User $actor, bool $force = false): CmsGlobalSection
    {
        $publishedUsages = $global->pageSections()
            ->whereHas('page', function ($q) {
                $q->where('status', 'published')
                    ->where('workflow_status', CmsWorkflowStatus::Published->value);
            })
            ->count();

        if ($publishedUsages > 0 && ! $force) {
            throw new DomainException(
                "Global section is referenced by {$publishedUsages} published page section(s).",
                422,
                'global_section_in_use'
            );
        }

        $global->is_enabled = false;
        $global->updated_by = $actor->id;
        $global->save();

        $this->audit->record('cms.global_section.archived', $global, null, ['force' => $force], $actor);

        return $global;
    }

    public function attachToPage(
        CmsPage $page,
        CmsGlobalSection $global,
        string $key,
        int $sortOrder,
        User $actor,
    ): CmsSection {
        if (! $global->is_enabled) {
            throw new DomainException('Cannot attach a disabled global section.', 422, 'global_section_disabled');
        }

        return $this->pages->upsertSection(
            $page,
            $key,
            $global->type,
            $global->content ?? [],
            $sortOrder,
            false,
            [
                'global_section_id' => $global->id,
                'layout_variant' => $global->layout_variant,
                'layout' => $global->layout,
                'style' => $global->style,
                'data_source' => $global->data_source,
                'visibility' => $global->visibility,
                'is_enabled' => true,
                'schema_version' => $global->schema_version,
            ],
            $actor
        );
    }

    public function detachAsLocalCopy(CmsSection $section, User $actor): CmsSection
    {
        if (! $section->global_section_id) {
            throw new DomainException('Section is not linked to a global section.', 422, 'not_global_link');
        }

        $global = $section->globalSection;
        if ($global) {
            $section->content = $global->content;
            $section->layout = $global->layout;
            $section->style = $global->style;
            $section->data_source = $global->data_source;
            $section->visibility = $global->visibility;
            $section->layout_variant = $global->layout_variant;
            $section->schema_version = $global->schema_version;
            $section->type = $global->type;
        }

        $section->global_section_id = null;
        $section->updated_by = $actor->id;
        $section->save();

        if ($section->page) {
            $section->page->bumpLockVersion();
            $section->page->updated_by = $actor->id;
            $section->page->save();
        }

        $this->audit->record('cms.section.detached_from_global', $section, null, [], $actor);

        return $section->fresh();
    }
}
