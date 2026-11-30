<?php

namespace App\Services\Cms;

use App\Enums\CmsWorkflowStatus;
use App\Exceptions\DomainException;
use App\Models\CmsPage;
use App\Models\CmsPublicationSchedule;
use App\Models\CmsSection;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class CmsPageService
{
    public function __construct(
        private readonly CmsRevisionService $revisions,
        private readonly SectionRegistry $registry,
        private readonly ?AuditLogger $audit = null,
        private readonly ?CmsStorefrontRevalidationService $revalidate = null,
    ) {}

    /**
     * Enabled sections must be renderable on the public storefront (Checkpoint E).
     */
    public function assertPublishableSections(CmsPage $page): void
    {
        $allowed = config('shopmind.cms.publishable_section_types', []);
        if (! is_array($allowed) || $allowed === []) {
            return;
        }

        // Always reload — loadMissing skips if a stale empty relation was already eager-loaded.
        $page->load('sections');
        $blocked = [];
        foreach ($page->sections as $section) {
            if (! $section->is_enabled) {
                continue;
            }
            $canonical = $this->registry->canonicalize((string) $section->type);
            if (! in_array($canonical, $allowed, true)) {
                $blocked[] = $section->key.':'.$canonical;
            }
        }

        if ($blocked !== []) {
            throw new DomainException(
                'Cannot publish: enabled sections lack storefront renderers ['.implode(', ', $blocked).']. Disable them or wait for Checkpoint coverage.',
                422,
                'cms_unpublishable_sections',
                ['sections' => $blocked]
            );
        }
    }

    public function assertSlugAllowed(string $slug, ?string $locale = null, ?int $ignorePageId = null): void
    {
        $normalized = Str::lower(trim($slug, '/'));
        $reserved = config('shopmind.cms.reserved_slugs', []);
        if (in_array($normalized, $reserved, true) || in_array(Str::before($normalized, '/'), $reserved, true)) {
            throw new DomainException(
                "Slug [{$normalized}] conflicts with a reserved storefront route.",
                422,
                'cms_slug_reserved'
            );
        }

        $query = CmsPage::query()->where('slug', $normalized);
        if ($locale) {
            $query->where('locale', $locale);
        }
        if ($ignorePageId) {
            $query->where('id', '!=', $ignorePageId);
        }
        if ($query->exists()) {
            throw new DomainException('A page with this slug and locale already exists.', 422, 'cms_slug_taken');
        }
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function create(array $data, ?User $actor = null): CmsPage
    {
        $locale = $data['locale'] ?? config('shopmind.cms.default_locale', 'en');
        if (! in_array($locale, config('shopmind.cms.locales', ['en', 'bn']), true)) {
            throw new DomainException('Unsupported CMS locale.', 422, 'invalid_locale');
        }

        $slug = $data['slug'] ?? Str::slug($data['title']);
        $this->assertSlugAllowed($slug, $locale);

        $page = CmsPage::query()->create([
            'title' => $data['title'],
            'slug' => $slug,
            'locale' => $locale,
            'translation_group' => $data['translation_group'] ?? (string) Str::uuid(),
            'status' => 'draft',
            'workflow_status' => CmsWorkflowStatus::Draft->value,
            'template' => $data['template'] ?? 'default',
            'seo_title' => $data['seo_title'] ?? null,
            'seo_description' => $data['seo_description'] ?? null,
            'seo_keywords' => $data['seo_keywords'] ?? null,
            'canonical_url' => $data['canonical_url'] ?? null,
            'og_image_path' => $data['og_image_path'] ?? null,
            'noindex' => (bool) ($data['noindex'] ?? false),
            'meta' => $data['meta'] ?? null,
            'created_by' => $actor?->id,
            'updated_by' => $actor?->id,
            'lock_version' => 1,
        ]);

        $this->revisions->snapshot('page', $page->id, $this->pageSnapshot($page), $actor, true, 'created');
        $this->auditLogger()?->record('cms.page.created', $page, null, ['slug' => $page->slug], $actor);

        return $page;
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function update(CmsPage $page, array $data, ?User $actor = null): CmsPage
    {
        if (isset($data['lock_version']) && (int) $data['lock_version'] !== (int) $page->lock_version) {
            throw new DomainException('Page was modified by another editor.', 409, 'cms_version_conflict');
        }

        if (isset($data['slug']) || isset($data['locale'])) {
            $this->assertSlugAllowed(
                (string) ($data['slug'] ?? $page->slug),
                (string) ($data['locale'] ?? $page->locale),
                $page->id
            );
        }

        if ($page->workflow_status === CmsWorkflowStatus::Published->value && config('shopmind.cms.require_approval_to_publish')) {
            $page->workflow_status = CmsWorkflowStatus::Draft->value;
            $page->status = 'draft';
        }

        $before = $page->only(['title', 'slug', 'locale', 'template', 'seo_title']);
        $page->fill(collect($data)->only([
            'title', 'slug', 'locale', 'translation_group', 'template',
            'seo_title', 'seo_description', 'seo_keywords', 'canonical_url', 'og_image_path', 'noindex', 'meta',
        ])->all());
        $page->updated_by = $actor?->id;
        $page->bumpLockVersion();
        $page->save();

        $this->revisions->snapshot('page', $page->id, $this->pageSnapshot($page->fresh('sections')), $actor, true, 'updated');
        $this->auditLogger()?->record('cms.page.updated', $page, $before, $page->only(['title', 'slug', 'locale', 'template', 'seo_title']), $actor);

        return $page->fresh('sections');
    }

    private function auditLogger(): ?AuditLogger
    {
        if ($this->audit !== null) {
            return $this->audit;
        }

        return app()->bound(AuditLogger::class) ? app(AuditLogger::class) : null;
    }

    /**
     * Configure homepage (or page) section. CMS never touches inventory/payments.
     *
     * @param  array<string, mixed>  $content
     * @param  array<string, mixed>  $options
     */
    public function upsertSection(
        CmsPage $page,
        string $key,
        string $type,
        array $content,
        int $sortOrder = 0,
        bool $homepage = false,
        array $options = [],
        ?User $actor = null,
    ): CmsSection {
        $validated = $this->registry->validatePayload($type, $content, array_merge($options, [
            'is_enabled' => $options['is_enabled'] ?? true,
        ]), strict: false);

        $section = CmsSection::query()->firstOrNew([
            'cms_page_id' => $page->id,
            'key' => $key,
        ]);
        $isNew = ! $section->exists;

        $section->fill([
            'type' => $validated['type'],
            'schema_version' => $validated['schema_version'],
            'layout_variant' => $validated['layout_variant'],
            'content' => $validated['content'],
            'layout' => $validated['layout'],
            'style' => $validated['style'],
            'data_source' => $validated['data_source'],
            'visibility' => $validated['visibility'],
            'is_enabled' => $validated['is_enabled'],
            'sort_order' => $sortOrder,
            'locale' => $page->locale,
            'is_homepage' => $homepage,
            'global_section_id' => $options['global_section_id'] ?? null,
            'updated_by' => $actor?->id,
        ]);

        if ($isNew) {
            $section->created_by = $actor?->id;
        }

        $section->save();

        $page->updated_by = $actor?->id;
        $page->bumpLockVersion();
        $page->save();

        return $section->fresh();
    }

    /**
     * @param  list<array{id?: int, key?: string, sort_order: int}>  $ordered
     * @return list<CmsSection>
     */
    public function reorderSections(CmsPage $page, array $ordered, ?User $actor = null): array
    {
        return DB::transaction(function () use ($page, $ordered, $actor) {
            $sections = $page->sections()->get()->keyBy('id');
            $byKey = $page->sections()->get()->keyBy('key');

            foreach ($ordered as $row) {
                $section = null;
                if (! empty($row['id'])) {
                    $section = $sections->get((int) $row['id']);
                } elseif (! empty($row['key'])) {
                    $section = $byKey->get((string) $row['key']);
                }

                if (! $section || (int) $section->cms_page_id !== (int) $page->id) {
                    throw new DomainException('Section does not belong to this page.', 422, 'section_ownership');
                }

                $section->sort_order = (int) $row['sort_order'];
                $section->updated_by = $actor?->id;
                $section->save();
            }

            $page->updated_by = $actor?->id;
            $page->bumpLockVersion();
            $page->save();

            $this->revisions->snapshot(
                'page',
                $page->id,
                $this->pageSnapshot($page->fresh('sections')),
                $actor,
                true,
                'sections_reordered'
            );

            return $page->fresh('sections')->sections->all();
        });
    }

    /**
     * Atomically save draft section ordering + edits in a single revision & lock bump.
     *
     * @param  list<array<string, mixed>>  $sections
     */
    public function syncDraftSections(CmsPage $page, array $sections, ?User $actor = null): CmsPage
    {
        return DB::transaction(function () use ($page, $sections, $actor) {
            foreach ($sections as $index => $row) {
                $key = (string) ($row['key'] ?? '');
                if ($key === '') {
                    continue;
                }
                $type = (string) ($row['type'] ?? 'rich_text');
                $validated = $this->registry->validatePayload(
                    $type,
                    (array) ($row['content'] ?? []),
                    [
                        'is_enabled' => $row['is_enabled'] ?? true,
                        'visibility' => $row['visibility'] ?? ['desktop' => true, 'mobile' => true],
                        'layout_variant' => $row['layout_variant'] ?? null,
                        'layout' => $row['layout'] ?? null,
                        'style' => $row['style'] ?? null,
                        'data_source' => $row['data_source'] ?? null,
                        'schema_version' => $row['schema_version'] ?? null,
                    ],
                    strict: false,
                );

                $section = CmsSection::query()->firstOrNew([
                    'cms_page_id' => $page->id,
                    'key' => $key,
                ]);
                if (! $section->exists) {
                    $section->created_by = $actor?->id;
                }
                $section->fill([
                    'type' => $validated['type'],
                    'schema_version' => $validated['schema_version'],
                    'layout_variant' => $validated['layout_variant'],
                    'content' => $validated['content'],
                    'layout' => $validated['layout'],
                    'style' => $validated['style'],
                    'data_source' => $validated['data_source'],
                    'visibility' => $validated['visibility'],
                    'is_enabled' => $validated['is_enabled'],
                    'sort_order' => (int) ($row['sort_order'] ?? $index),
                    'locale' => $page->locale,
                    'is_homepage' => array_key_exists('is_homepage', $row)
                        ? (bool) $row['is_homepage']
                        : (bool) ($section->is_homepage ?: $page->slug === 'home'),
                    'global_section_id' => $row['global_section_id'] ?? $section->global_section_id,
                    'updated_by' => $actor?->id,
                ]);
                $section->save();
            }

            if ($page->workflow_status === CmsWorkflowStatus::Published->value && config('shopmind.cms.require_approval_to_publish')) {
                $page->workflow_status = CmsWorkflowStatus::Draft->value;
                $page->status = 'draft';
            }

            $page->updated_by = $actor?->id;
            $page->bumpLockVersion();
            $page->save();

            $fresh = $page->fresh('sections');
            $this->revisions->snapshot('page', $page->id, $this->pageSnapshot($fresh), $actor, true, 'draft_saved');
            $this->auditLogger()?->record('cms.page.draft_saved', $page, null, ['sections' => count($sections)], $actor);

            return $fresh;
        });
    }

    public function setSectionEnabled(CmsSection $section, bool $enabled, ?User $actor = null): CmsSection
    {
        if ($section->page === null) {
            $section->load('page');
        }

        $section->is_enabled = $enabled;
        $section->updated_by = $actor?->id;
        $section->save();

        if ($section->page) {
            $section->page->updated_by = $actor?->id;
            $section->page->bumpLockVersion();
            $section->page->save();
        }

        return $section->fresh();
    }

    public function deleteSection(CmsSection $section, ?User $actor = null): void
    {
        $page = $section->page;
        $section->delete();

        if ($page) {
            $page->updated_by = $actor?->id;
            $page->bumpLockVersion();
            $page->save();
            $this->revisions->snapshot('page', $page->id, $this->pageSnapshot($page->fresh('sections')), $actor, true, 'section_deleted');
        }
    }

    public function submitForReview(CmsPage $page): CmsPage
    {
        $page->workflow_status = CmsWorkflowStatus::InReview->value;
        $page->save();

        return $page;
    }

    public function approve(CmsPage $page, User $reviewer): CmsPage
    {
        if ($page->workflow_status !== CmsWorkflowStatus::InReview->value) {
            throw new DomainException('Page is not in review.', 422, 'invalid_cms_state');
        }
        $page->workflow_status = CmsWorkflowStatus::Approved->value;
        $page->reviewed_by = $reviewer->id;
        $page->reviewed_at = now();
        $page->save();

        return $page;
    }

    public function publish(CmsPage $page, User $actor, ?\DateTimeInterface $publishAt = null): CmsPage
    {
        $require = (bool) config('shopmind.cms.require_approval_to_publish', true);
        if ($require && ! in_array($page->workflow_status, [
            CmsWorkflowStatus::Approved->value,
            CmsWorkflowStatus::Published->value,
            CmsWorkflowStatus::Scheduled->value,
        ], true)) {
            throw new DomainException('Page must be approved before publish.', 422, 'cms_not_approved');
        }

        $this->assertPublishableSections($page);

        $at = $publishAt ? Carbon::parse($publishAt) : now();

        if ($at->gt(now())) {
            $page->workflow_status = CmsWorkflowStatus::Scheduled->value;
            $page->status = 'draft';
            $page->scheduled_publish_at = $at;
            $page->updated_by = $actor->id;
            $page->bumpLockVersion();
            $page->save();

            CmsPublicationSchedule::query()->create([
                'schedulable_type' => 'page',
                'schedulable_id' => $page->id,
                'action' => 'publish',
                'scheduled_for' => $at,
                'timezone' => config('shopmind.cms.timezone', 'Asia/Dhaka'),
                'status' => 'pending',
                'created_by' => $actor->id,
            ]);

            $this->revisions->snapshot('page', $page->id, $this->pageSnapshot($page->fresh('sections')), $actor, true, 'scheduled');

            return $page->fresh('sections');
        }

        return DB::transaction(function () use ($page, $actor, $at) {
            $snapshot = $this->pageSnapshot($page->load('sections'));

            $page->status = 'published';
            $page->workflow_status = CmsWorkflowStatus::Published->value;
            $page->published_at = $at;
            $page->scheduled_publish_at = null;
            $page->archived_at = null;
            $page->published_by = $actor->id;
            $page->updated_by = $actor->id;
            $page->published_snapshot = $snapshot;
            $page->bumpLockVersion();
            $page->save();

            $this->revisions->snapshot('page', $page->id, $snapshot, $actor, true, 'published', 'Published atomic snapshot');
            $this->auditLogger()?->record('cms.page.published', $page, null, [
                'published_at' => $page->published_at?->toIso8601String(),
            ], $actor);

            $published = $page->fresh('sections');
            ($this->revalidate ?? app(CmsStorefrontRevalidationService::class))->invalidatePage($published);

            return $published;
        });
    }

    public function archive(CmsPage $page, User $actor): CmsPage
    {
        $page->status = 'archived';
        $page->workflow_status = CmsWorkflowStatus::Archived->value;
        $page->archived_at = now();
        $page->updated_by = $actor->id;
        $page->bumpLockVersion();
        $page->save();

        $this->revisions->snapshot('page', $page->id, $this->pageSnapshot($page->fresh('sections')), $actor, true, 'archived');
        $this->auditLogger()?->record('cms.page.archived', $page, null, ['archived_at' => now()->toIso8601String()], $actor);

        return $page;
    }

    public function restoreFromArchive(CmsPage $page, User $actor): CmsPage
    {
        if ($page->workflow_status !== CmsWorkflowStatus::Archived->value && $page->archived_at === null) {
            throw new DomainException('Page is not archived.', 422, 'cms_not_archived');
        }

        $page->status = 'draft';
        $page->workflow_status = CmsWorkflowStatus::Draft->value;
        $page->archived_at = null;
        $page->updated_by = $actor->id;
        $page->bumpLockVersion();
        $page->save();

        $this->revisions->snapshot('page', $page->id, $this->pageSnapshot($page->fresh('sections')), $actor, true, 'restored');
        $this->auditLogger()?->record('cms.page.restored', $page, null, ['status' => 'draft'], $actor);

        return $page->fresh('sections');
    }

    public function reject(CmsPage $page, User $actor, ?string $reason = null): CmsPage
    {
        if ($page->workflow_status !== CmsWorkflowStatus::InReview->value) {
            throw new DomainException('Only pages in review can be rejected.', 422, 'invalid_cms_state');
        }

        $meta = $page->meta ?? [];
        $meta['reject_reason'] = $reason;
        $meta['rejected_by'] = $actor->id;
        $meta['rejected_at'] = now()->toIso8601String();

        $page->meta = $meta;
        $page->workflow_status = CmsWorkflowStatus::Draft->value;
        $page->status = 'draft';
        $page->updated_by = $actor->id;
        $page->bumpLockVersion();
        $page->save();

        $this->revisions->snapshot('page', $page->id, $this->pageSnapshot($page->fresh('sections')), $actor, true, 'rejected', $reason);
        $this->auditLogger()?->record('cms.page.rejected', $page, null, ['reason' => $reason], $actor);

        return $page;
    }

    public function cancelSchedule(CmsPage $page, User $actor): CmsPage
    {
        return DB::transaction(function () use ($page, $actor) {
            CmsPublicationSchedule::query()
                ->where('schedulable_type', 'page')
                ->where('schedulable_id', $page->id)
                ->where('status', 'pending')
                ->update([
                    'status' => 'cancelled',
                    'processed_at' => now(),
                    'failure_reason' => 'Cancelled by '.$actor->id,
                ]);

            $page->scheduled_publish_at = null;
            if ($page->workflow_status === CmsWorkflowStatus::Scheduled->value) {
                $page->workflow_status = CmsWorkflowStatus::Approved->value;
                $page->status = 'draft';
            }
            $page->updated_by = $actor->id;
            $page->bumpLockVersion();
            $page->save();

            $this->revisions->snapshot('page', $page->id, $this->pageSnapshot($page->fresh('sections')), $actor, true, 'schedule_cancelled');
            $this->auditLogger()?->record('cms.page.schedule_cancelled', $page, null, [], $actor);

            return $page->fresh('sections');
        });
    }

    public function duplicate(CmsPage $page, User $actor): CmsPage
    {
        return DB::transaction(function () use ($page, $actor) {
            $page->load('sections');
            $baseSlug = $page->slug.'-copy';
            $slug = $baseSlug;
            $n = 2;
            while (CmsPage::query()->where('slug', $slug)->where('locale', $page->locale)->exists()) {
                $slug = $baseSlug.'-'.$n;
                $n++;
            }
            $this->assertSlugAllowed($slug, $page->locale);

            $copy = CmsPage::query()->create([
                'title' => $page->title.' (Copy)',
                'slug' => $slug,
                'locale' => $page->locale,
                'translation_group' => (string) Str::uuid(),
                'status' => 'draft',
                'workflow_status' => CmsWorkflowStatus::Draft->value,
                'template' => $page->template,
                'seo_title' => $page->seo_title,
                'seo_description' => $page->seo_description,
                'seo_keywords' => $page->seo_keywords,
                'canonical_url' => null,
                'og_image_path' => $page->og_image_path,
                'noindex' => true,
                'meta' => array_merge($page->meta ?? [], ['duplicated_from' => $page->id]),
                'created_by' => $actor->id,
                'updated_by' => $actor->id,
                'lock_version' => 1,
            ]);

            foreach ($page->sections as $section) {
                CmsSection::query()->create([
                    'cms_page_id' => $copy->id,
                    'type' => $section->type,
                    'schema_version' => $section->schema_version,
                    'layout_variant' => $section->layout_variant,
                    'key' => $section->key,
                    'content' => $section->content,
                    'layout' => $section->layout,
                    'style' => $section->style,
                    'data_source' => $section->data_source,
                    'visibility' => $section->visibility,
                    'is_enabled' => $section->is_enabled,
                    'sort_order' => $section->sort_order,
                    'locale' => $copy->locale,
                    'is_homepage' => $section->is_homepage,
                    'global_section_id' => $section->global_section_id,
                    'created_by' => $actor->id,
                    'updated_by' => $actor->id,
                ]);
            }

            $this->revisions->snapshot('page', $copy->id, $this->pageSnapshot($copy->fresh('sections')), $actor, true, 'duplicated');
            $this->auditLogger()?->record('cms.page.duplicated', $copy, null, ['from' => $page->id], $actor);

            return $copy->fresh('sections');
        });
    }

    public function duplicateSection(CmsSection $section, User $actor): CmsSection
    {
        $page = $section->page ?? $section->load('page')->page;
        if (! $page) {
            throw new DomainException('Section page missing.', 422, 'section_orphaned');
        }

        $baseKey = $section->key.'-copy';
        $key = $baseKey;
        $n = 2;
        while (CmsSection::query()->where('cms_page_id', $page->id)->where('key', $key)->exists()) {
            $key = $baseKey.'-'.$n;
            $n++;
        }

        $maxSort = (int) CmsSection::query()->where('cms_page_id', $page->id)->max('sort_order');

        return $this->upsertSection(
            $page,
            $key,
            $section->type,
            $section->content ?? [],
            $maxSort + 1,
            (bool) $section->is_homepage,
            [
                'schema_version' => $section->schema_version,
                'layout_variant' => $section->layout_variant,
                'layout' => $section->layout,
                'style' => $section->style,
                'data_source' => $section->data_source,
                'visibility' => $section->visibility,
                'is_enabled' => $section->is_enabled,
                'global_section_id' => null,
            ],
            $actor
        );
    }

    /**
     * @param  array{desktop?: bool, mobile?: bool}  $visibility
     */
    public function updateSectionVisibility(CmsSection $section, array $visibility, ?User $actor = null): CmsSection
    {
        $section->visibility = [
            'desktop' => (bool) ($visibility['desktop'] ?? true),
            'mobile' => (bool) ($visibility['mobile'] ?? true),
        ];
        $section->updated_by = $actor?->id;
        $section->save();

        if ($section->page) {
            $section->page->updated_by = $actor?->id;
            $section->page->bumpLockVersion();
            $section->page->save();
        }

        return $section->fresh();
    }

    /**
     * @return array{left: array, right: array, changed_keys: list<string>}
     */
    public function compareRevisions(CmsPage $page, int $leftVersion, int $rightVersion): array
    {
        $left = $this->revisions->find('page', $page->id, $leftVersion);
        $right = $this->revisions->find('page', $page->id, $rightVersion);
        if (! $left || ! $right) {
            throw new DomainException('Revision not found.', 404, 'revision_not_found');
        }

        $a = $left->snapshot ?? [];
        $b = $right->snapshot ?? [];
        $keys = array_unique(array_merge(array_keys($a), array_keys($b)));
        $changed = [];
        foreach ($keys as $key) {
            if (($a[$key] ?? null) != ($b[$key] ?? null)) {
                $changed[] = $key;
            }
        }

        return [
            'left' => $a,
            'right' => $b,
            'changed_keys' => $changed,
        ];
    }

    public function rollback(CmsPage $page, int $version, User $actor): CmsPage
    {
        $rev = $this->revisions->find('page', $page->id, $version);
        if (! $rev) {
            throw new DomainException('Revision not found.', 404, 'revision_not_found');
        }

        return DB::transaction(function () use ($page, $rev, $actor) {
            $snap = $rev->snapshot;
            $page->fill(collect($snap)->only([
                'title', 'slug', 'locale', 'template', 'seo_title', 'seo_description',
                'seo_keywords', 'canonical_url', 'og_image_path', 'noindex', 'meta',
            ])->all());
            $page->workflow_status = CmsWorkflowStatus::Draft->value;
            $page->status = 'draft';
            $page->updated_by = $actor->id;
            $page->bumpLockVersion();
            $page->save();

            if (isset($snap['sections']) && is_array($snap['sections'])) {
                CmsSection::query()->where('cms_page_id', $page->id)->delete();
                foreach ($snap['sections'] as $index => $sectionSnap) {
                    CmsSection::query()->create([
                        'cms_page_id' => $page->id,
                        'type' => $sectionSnap['type'] ?? 'rich_text',
                        'schema_version' => (int) ($sectionSnap['schema_version'] ?? 1),
                        'layout_variant' => $sectionSnap['layout_variant'] ?? null,
                        'key' => $sectionSnap['key'] ?? ('section_'.$index),
                        'content' => $sectionSnap['content'] ?? [],
                        'layout' => $sectionSnap['layout'] ?? null,
                        'style' => $sectionSnap['style'] ?? null,
                        'data_source' => $sectionSnap['data_source'] ?? null,
                        'visibility' => $sectionSnap['visibility'] ?? ['desktop' => true, 'mobile' => true],
                        'is_enabled' => (bool) ($sectionSnap['is_enabled'] ?? true),
                        'sort_order' => (int) ($sectionSnap['sort_order'] ?? $index),
                        'locale' => $sectionSnap['locale'] ?? $page->locale,
                        'is_homepage' => (bool) ($sectionSnap['is_homepage'] ?? false),
                        'global_section_id' => $sectionSnap['global_section_id'] ?? null,
                        'created_by' => $actor->id,
                        'updated_by' => $actor->id,
                    ]);
                }
            }

            $this->revisions->snapshot(
                'page',
                $page->id,
                array_merge($this->pageSnapshot($page->fresh('sections')), ['rolled_back_from' => $rev->version]),
                $actor,
                true,
                'rolled_back'
            );

            return $page->fresh('sections');
        });
    }

    public function publicBySlug(string $slug, string $locale = 'en', ?string $device = null): CmsPage
    {
        $page = CmsPage::query()
            ->where('slug', $slug)
            ->where('locale', $locale)
            ->first();

        if (! $page || ! $page->isPubliclyVisible()) {
            throw new DomainException('Page not found.', 404, 'cms_page_not_found');
        }

        // Prefer atomic published snapshot so draft edits never leak publicly.
        $snapshot = $page->published_snapshot;
        if (is_array($snapshot) && isset($snapshot['sections']) && is_array($snapshot['sections'])) {
            $sections = collect($snapshot['sections'])
                ->filter(function ($row) use ($device) {
                    if (! is_array($row)) {
                        return false;
                    }
                    if (($row['is_enabled'] ?? true) === false) {
                        return false;
                    }
                    if ($device === 'mobile' || $device === 'desktop') {
                        $visibility = $row['visibility'] ?? ['desktop' => true, 'mobile' => true];
                        if (is_array($visibility) && ($visibility[$device] ?? true) === false) {
                            return false;
                        }
                    }

                    return true;
                })
                ->sortBy(fn ($row) => (int) ($row['sort_order'] ?? 0))
                ->values()
                ->map(fn ($row, $index) => new CmsSection([
                    'id' => $row['id'] ?? null,
                    'cms_page_id' => $page->id,
                    'type' => $row['type'] ?? 'rich_text',
                    'schema_version' => $row['schema_version'] ?? 1,
                    'layout_variant' => $row['layout_variant'] ?? null,
                    'key' => $row['key'] ?? ('section_'.$index),
                    'content' => $row['content'] ?? [],
                    'layout' => $row['layout'] ?? null,
                    'style' => $row['style'] ?? null,
                    'data_source' => $row['data_source'] ?? null,
                    'visibility' => $row['visibility'] ?? ['desktop' => true, 'mobile' => true],
                    'is_enabled' => (bool) ($row['is_enabled'] ?? true),
                    'sort_order' => (int) ($row['sort_order'] ?? $index),
                    'locale' => $row['locale'] ?? $page->locale,
                    'is_homepage' => (bool) ($row['is_homepage'] ?? false),
                    'global_section_id' => $row['global_section_id'] ?? null,
                ]));

            $page->setRelation('sections', $sections);

            return $page;
        }

        $page->load(['sections' => function ($q) use ($device) {
            $q->where('is_enabled', true)->orderBy('sort_order');
            if ($device === 'mobile' || $device === 'desktop') {
                $q->forDevice($device);
            }
        }]);

        return $page;
    }

    /**
     * @return array<string, mixed>
     */
    public function pageSnapshot(CmsPage $page): array
    {
        $page->loadMissing('sections');

        return [
            'id' => $page->id,
            'title' => $page->title,
            'slug' => $page->slug,
            'locale' => $page->locale,
            'translation_group' => $page->translation_group,
            'template' => $page->template,
            'status' => $page->status,
            'workflow_status' => $page->workflow_status,
            'seo_title' => $page->seo_title,
            'seo_description' => $page->seo_description,
            'seo_keywords' => $page->seo_keywords,
            'canonical_url' => $page->canonical_url,
            'og_image_path' => $page->og_image_path,
            'noindex' => $page->noindex,
            'meta' => $page->meta,
            'sections' => $page->sections->map(fn (CmsSection $s) => [
                'id' => $s->id,
                'type' => $s->type,
                'schema_version' => $s->schema_version,
                'layout_variant' => $s->layout_variant,
                'key' => $s->key,
                'content' => $s->content,
                'layout' => $s->layout,
                'style' => $s->style,
                'data_source' => $s->data_source,
                'visibility' => $s->visibility,
                'is_enabled' => $s->is_enabled,
                'sort_order' => $s->sort_order,
                'locale' => $s->locale,
                'is_homepage' => $s->is_homepage,
                'global_section_id' => $s->global_section_id,
            ])->values()->all(),
        ];
    }
}
