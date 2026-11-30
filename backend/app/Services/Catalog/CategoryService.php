<?php

namespace App\Services\Catalog;

use App\Exceptions\DomainException;
use App\Models\Category;
use App\Models\CategorySpecificationTemplate;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class CategoryService
{
    public function __construct(
        private readonly AuditLogger $audit,
    ) {}

    /**
     * @param  array<string, mixed>  $data
     */
    public function create(array $data, ?User $actor = null, ?string $ip = null, ?string $correlationId = null): Category
    {
        return DB::transaction(function () use ($data, $actor, $ip, $correlationId) {
            $data['slug'] = $this->uniqueSlug($data['slug'] ?? Str::slug($data['name']));
            if (! empty($data['parent_id'])) {
                $this->assertValidParent((int) $data['parent_id']);
            }

            $this->assertHomepageLimit(null, $data);

            $category = Category::query()->create($data);

            $this->audit->record(
                action: 'catalog.category.created',
                subject: $category,
                before: null,
                after: $category->only(['id', 'name', 'slug', 'parent_id', 'is_active']),
                actor: $actor,
                ipAddress: $ip,
                correlationId: $correlationId,
            );

            return $category->fresh(['parent', 'children', 'specificationTemplates']);
        });
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function update(Category $category, array $data, ?User $actor = null, ?string $ip = null, ?string $correlationId = null): Category
    {
        return DB::transaction(function () use ($category, $data, $actor, $ip, $correlationId) {
            $before = $category->only([
                'name',
                'slug',
                'parent_id',
                'is_active',
                'show_on_homepage',
                'sort_order',
                'description',
            ]);

            if (isset($data['slug'])) {
                $data['slug'] = $this->uniqueSlug($data['slug'], $category->id);
            }
            if (array_key_exists('parent_id', $data)) {
                $parentId = $data['parent_id'];
                if ($parentId !== null) {
                    if ((int) $parentId === (int) $category->id) {
                        throw new DomainException('A category cannot be its own parent.', 422, 'invalid_parent');
                    }
                    $this->assertValidParent((int) $parentId, $category->id);
                }
            }

            $this->assertHomepageLimit($category, $data);

            $category->fill($data)->save();

            $this->audit->record(
                action: 'catalog.category.updated',
                subject: $category,
                before: $before,
                after: $category->only(array_keys($before)),
                actor: $actor,
                ipAddress: $ip,
                correlationId: $correlationId,
            );

            return $category->fresh(['parent', 'children', 'specificationTemplates']);
        });
    }

    public function delete(Category $category, ?User $actor = null, ?string $ip = null, ?string $correlationId = null): void
    {
        if ($category->children()->exists()) {
            throw new DomainException('Remove or reassign child categories first.', 422, 'category_has_children');
        }
        if ($category->products()->exists() || $category->additionalProducts()->exists()) {
            throw new DomainException('Reassign products before deleting this category.', 422, 'category_has_products');
        }

        DB::transaction(function () use ($category, $actor, $ip, $correlationId) {
            $before = $category->only(['id', 'slug']);
            $category->delete();
            $this->audit->record(
                action: 'catalog.category.deleted',
                subject: $category,
                before: $before,
                after: null,
                actor: $actor,
                ipAddress: $ip,
                correlationId: $correlationId,
            );
        });
    }

    /**
     * @param  list<array{group_name?: string|null, label: string, value_type?: string, is_required?: bool, sort_order?: int}>  $templates
     */
    public function syncSpecificationTemplates(Category $category, array $templates): Category
    {
        return DB::transaction(function () use ($category, $templates) {
            $category->specificationTemplates()->delete();
            foreach ($templates as $index => $row) {
                CategorySpecificationTemplate::query()->create([
                    'category_id' => $category->id,
                    'group_name' => $row['group_name'] ?? null,
                    'label' => $row['label'],
                    'value_type' => $row['value_type'] ?? 'text',
                    'is_required' => (bool) ($row['is_required'] ?? false),
                    'sort_order' => $row['sort_order'] ?? $index,
                ]);
            }

            return $category->fresh(['specificationTemplates']);
        });
    }

    /**
     * @param  list<array{attribute_id: int, is_required?: bool, sort_order?: int}>  $rows
     */
    public function syncAttributes(Category $category, array $rows): Category
    {
        $sync = [];
        foreach ($rows as $index => $row) {
            $sync[$row['attribute_id']] = [
                'is_required' => (bool) ($row['is_required'] ?? false),
                'sort_order' => $row['sort_order'] ?? $index,
            ];
        }
        $category->attributes()->sync($sync);

        return $category->fresh(['attributes']);
    }

    /**
     * Homepage can feature at most Category::HOMEPAGE_LIMIT categories.
     *
     * @param  array<string, mixed>  $data
     */
    private function assertHomepageLimit(?Category $category, array $data): void
    {
        if (! array_key_exists('show_on_homepage', $data) || ! $data['show_on_homepage']) {
            return;
        }

        if ($category?->show_on_homepage) {
            return;
        }

        $already = Category::query()
            ->where('show_on_homepage', true)
            ->when($category, fn ($q) => $q->where('id', '!=', $category->id))
            ->count();

        if ($already >= Category::HOMEPAGE_LIMIT) {
            throw new DomainException(
                'Homepage can show at most '.Category::HOMEPAGE_LIMIT.' categories.',
                422,
                'homepage_category_limit',
            );
        }
    }

    private function assertValidParent(int $parentId, ?int $excludingId = null): void
    {
        $parent = Category::query()->find($parentId);
        if (! $parent) {
            throw new DomainException('Parent category not found.', 422, 'invalid_parent');
        }

        if ($excludingId === null) {
            return;
        }

        // Prevent cycles: walk up from proposed parent.
        $cursor = $parent;
        while ($cursor !== null) {
            if ((int) $cursor->id === (int) $excludingId) {
                throw new DomainException('Category hierarchy cycle detected.', 422, 'invalid_parent');
            }
            $cursor = $cursor->parent;
        }
    }

    private function uniqueSlug(string $slug, ?int $ignoreId = null): string
    {
        $base = Str::slug($slug);
        $candidate = $base;
        $i = 1;
        while (
            Category::withTrashed()
                ->where('slug', $candidate)
                ->when($ignoreId, fn ($q) => $q->where('id', '!=', $ignoreId))
                ->exists()
        ) {
            $candidate = $base.'-'.$i;
            $i++;
        }

        return $candidate;
    }
}
