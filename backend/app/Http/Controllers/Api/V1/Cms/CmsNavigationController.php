<?php

namespace App\Http\Controllers\Api\V1\Cms;

use App\Http\Controllers\Controller;
use App\Models\CmsNavigationItem;
use App\Models\CmsNavigationMenu;
use App\Services\Cms\CmsNavigationService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CmsNavigationController extends Controller
{
    public function __construct(
        private readonly CmsNavigationService $nav,
    ) {}

    public function index(): JsonResponse
    {
        return ApiResponse::data($this->nav->listMenus());
    }

    public function show(CmsNavigationMenu $navigationMenu): JsonResponse
    {
        return ApiResponse::data($this->nav->getMenu($navigationMenu));
    }

    /**
     * Public published navigation for storefront chrome (header/footer).
     */
    public function publicShow(Request $request, string $location): JsonResponse
    {
        $locale = $request->query('locale');
        $menu = $this->nav->publishedMenu(
            $location,
            is_string($locale) ? $locale : null
        );

        if (! $menu) {
            return ApiResponse::data([
                'menu' => null,
                'message' => 'Navigation not published',
            ]);
        }

        return ApiResponse::data(['menu' => $menu]);
    }

    public function upsertMenu(Request $request): JsonResponse
    {
        $data = $request->validate([
            'location' => ['required', 'string', 'max:64'],
            'name' => ['required', 'string', 'max:120'],
            'locale' => ['nullable', 'in:en,bn'],
            'is_published' => ['nullable', 'boolean'],
            'meta' => ['nullable', 'array'],
        ]);

        return ApiResponse::data($this->nav->upsertMenu($data, $request->user()));
    }

    public function addItem(Request $request, CmsNavigationMenu $navigationMenu): JsonResponse
    {
        $data = $request->validate([
            'label' => ['required', 'string', 'max:200'],
            'link_type' => ['nullable', 'string', 'max:32'],
            'link_value' => ['nullable', 'string', 'max:500'],
            'parent_id' => ['nullable', 'integer'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'is_enabled' => ['nullable', 'boolean'],
            'meta' => ['nullable', 'array'],
        ]);

        return ApiResponse::data($this->nav->addItem($navigationMenu, $data, $request->user()), 201);
    }

    public function updateItem(Request $request, CmsNavigationItem $navigationItem): JsonResponse
    {
        $data = $request->validate([
            'label' => ['sometimes', 'string', 'max:200'],
            'link_type' => ['nullable', 'string', 'max:32'],
            'link_value' => ['nullable', 'string', 'max:500'],
            'parent_id' => ['nullable'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'is_enabled' => ['nullable', 'boolean'],
            'meta' => ['nullable', 'array'],
        ]);

        return ApiResponse::data($this->nav->updateItem($navigationItem, $data, $request->user()));
    }

    public function deleteItem(Request $request, CmsNavigationItem $navigationItem): JsonResponse
    {
        $this->nav->deleteItem($navigationItem, $request->user());

        return ApiResponse::data(['deleted' => true]);
    }

    public function reorder(Request $request, CmsNavigationMenu $navigationMenu): JsonResponse
    {
        $data = $request->validate([
            'items' => ['required', 'array', 'min:1'],
            'items.*.id' => ['required', 'integer'],
            'items.*.sort_order' => ['required', 'integer', 'min:0'],
            'items.*.parent_id' => ['nullable'],
        ]);

        return ApiResponse::data($this->nav->reorderItems($navigationMenu, $data['items'], $request->user()));
    }
}
