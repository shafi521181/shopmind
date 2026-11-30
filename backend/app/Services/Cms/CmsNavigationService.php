<?php

namespace App\Services\Cms;

use App\Exceptions\DomainException;
use App\Models\CmsNavigationItem;
use App\Models\CmsNavigationMenu;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use Illuminate\Support\Facades\DB;

class CmsNavigationService
{
    public function __construct(
        private readonly AuditLogger $audit,
    ) {}

    /**
     * @return list<CmsNavigationMenu>
     */
    public function listMenus(): array
    {
        return CmsNavigationMenu::query()->with('items')->orderBy('location')->get()->all();
    }

    public function getMenu(CmsNavigationMenu $menu): CmsNavigationMenu
    {
        return $menu->load(['items' => fn ($q) => $q->orderBy('sort_order')]);
    }

    /**
     * Public storefront navigation — published menus only, enabled items only.
     *
     * @return array{location: string, name: string, locale: string, items: list<array<string, mixed>>}|null
     */
    public function publishedMenu(string $location, ?string $locale = null): ?array
    {
        $query = CmsNavigationMenu::query()
            ->where('location', $location)
            ->where('is_published', true);
        if ($locale) {
            $query->where('locale', $locale);
        }

        $menu = $query->with(['items' => fn ($q) => $q->where('is_enabled', true)->orderBy('sort_order')])->first();
        if (! $menu) {
            return null;
        }

        return [
            'location' => $menu->location,
            'name' => $menu->name,
            'locale' => $menu->locale,
            'items' => $menu->items->map(fn (CmsNavigationItem $item) => [
                'id' => $item->id,
                'parent_id' => $item->parent_id,
                'label' => $item->label,
                'link_type' => $item->link_type,
                'link_value' => $item->link_value,
                'sort_order' => $item->sort_order,
                'meta' => $item->meta,
            ])->values()->all(),
        ];
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function upsertMenu(array $data, User $actor): CmsNavigationMenu
    {
        $menu = CmsNavigationMenu::query()->updateOrCreate(
            ['location' => $data['location']],
            [
                'name' => $data['name'],
                'locale' => $data['locale'] ?? config('shopmind.cms.default_locale', 'en'),
                'is_published' => (bool) ($data['is_published'] ?? false),
                'meta' => $data['meta'] ?? null,
                'updated_by' => $actor->id,
            ]
        );

        $this->audit->record('cms.nav.menu_upserted', $menu, null, ['location' => $menu->location], $actor);
        if ($menu->is_published) {
            app(CmsStorefrontRevalidationService::class)->invalidatePaths(['/'], ['cms', 'cms-nav'], $menu->location, $menu->locale);
        }

        return $menu->fresh('items');
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function addItem(CmsNavigationMenu $menu, array $data, User $actor): CmsNavigationItem
    {
        $parentId = $data['parent_id'] ?? null;
        if ($parentId) {
            $this->assertParentBelongs($menu, (int) $parentId);
            $this->assertDepth($menu, (int) $parentId, 1);
        }

        $item = CmsNavigationItem::query()->create([
            'cms_navigation_menu_id' => $menu->id,
            'parent_id' => $parentId,
            'label' => $data['label'],
            'link_type' => $data['link_type'] ?? 'url',
            'link_value' => $data['link_value'] ?? null,
            'sort_order' => (int) ($data['sort_order'] ?? 0),
            'is_enabled' => (bool) ($data['is_enabled'] ?? true),
            'meta' => $data['meta'] ?? null,
        ]);

        $menu->updated_by = $actor->id;
        $menu->save();
        $this->audit->record('cms.nav.item_created', $menu, null, ['item_id' => $item->id], $actor);

        return $item;
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function updateItem(CmsNavigationItem $item, array $data, User $actor): CmsNavigationItem
    {
        if (isset($data['parent_id'])) {
            $parentId = $data['parent_id'] ? (int) $data['parent_id'] : null;
            if ($parentId === $item->id) {
                throw new DomainException('Navigation item cannot be its own parent.', 422, 'nav_cycle');
            }
            if ($parentId) {
                $this->assertParentBelongs($item->menu ?? $item->load('menu')->menu, $parentId);
                if ($this->wouldCreateCycle($item, $parentId)) {
                    throw new DomainException('Navigation nesting would create a cycle.', 422, 'nav_cycle');
                }
                $this->assertDepth($item->menu, $parentId, 1);
            }
            $item->parent_id = $parentId;
        }

        if (array_key_exists('link_value', $data)) {
            $data['link_value'] = CmsContentSanitizer::sanitizeUrl($data['link_value']);
        }
        $item->fill(collect($data)->only([
            'label', 'link_type', 'link_value', 'sort_order', 'is_enabled', 'meta',
        ])->all());
        $item->save();

        $menu = $item->menu;
        if ($menu) {
            $menu->updated_by = $actor->id;
            $menu->save();
        }

        return $item->fresh();
    }

    public function deleteItem(CmsNavigationItem $item, User $actor): void
    {
        $menu = $item->menu;
        $item->delete();
        if ($menu) {
            $menu->updated_by = $actor->id;
            $menu->save();
            $this->audit->record('cms.nav.item_deleted', $menu, null, ['item_id' => $item->id], $actor);
        }
    }

    /**
     * @param  list<array{id: int, sort_order: int, parent_id?: int|null}>  $ordered
     * @return list<CmsNavigationItem>
     */
    public function reorderItems(CmsNavigationMenu $menu, array $ordered, User $actor): array
    {
        return DB::transaction(function () use ($menu, $ordered, $actor) {
            $items = $menu->items()->get()->keyBy('id');
            foreach ($ordered as $row) {
                $item = $items->get((int) $row['id']);
                if (! $item) {
                    throw new DomainException('Navigation item not in menu.', 422, 'nav_item_missing');
                }
                if (array_key_exists('parent_id', $row)) {
                    $parentId = $row['parent_id'] !== null ? (int) $row['parent_id'] : null;
                    if ($parentId && $this->wouldCreateCycle($item, $parentId)) {
                        throw new DomainException('Navigation nesting would create a cycle.', 422, 'nav_cycle');
                    }
                    $item->parent_id = $parentId;
                }
                $item->sort_order = (int) $row['sort_order'];
                $item->save();
            }
            $menu->updated_by = $actor->id;
            $menu->save();

            return $menu->fresh('items')->items->all();
        });
    }

    private function assertParentBelongs(CmsNavigationMenu $menu, int $parentId): void
    {
        $exists = CmsNavigationItem::query()
            ->where('cms_navigation_menu_id', $menu->id)
            ->whereKey($parentId)
            ->exists();
        if (! $exists) {
            throw new DomainException('Parent item not found in menu.', 422, 'nav_parent_invalid');
        }
    }

    private function assertDepth(CmsNavigationMenu $menu, int $parentId, int $addedDepth): void
    {
        $max = (int) config('shopmind.cms.nav_max_depth', 4);
        $depth = 1;
        $current = CmsNavigationItem::query()->find($parentId);
        while ($current?->parent_id) {
            $depth++;
            if ($depth + $addedDepth > $max) {
                throw new DomainException("Navigation max depth is {$max}.", 422, 'nav_depth');
            }
            $current = CmsNavigationItem::query()->find($current->parent_id);
        }
        if ($depth + $addedDepth > $max) {
            throw new DomainException("Navigation max depth is {$max}.", 422, 'nav_depth');
        }
    }

    private function wouldCreateCycle(CmsNavigationItem $item, int $newParentId): bool
    {
        $current = CmsNavigationItem::query()->find($newParentId);
        while ($current) {
            if ((int) $current->id === (int) $item->id) {
                return true;
            }
            $current = $current->parent_id
                ? CmsNavigationItem::query()->find($current->parent_id)
                : null;
        }

        return false;
    }
}
