<?php

namespace App\Http\Controllers\Api\V1\Commerce;

use App\Http\Controllers\Controller;
use App\Models\WishlistItem;
use App\Services\Commerce\WishlistService;
use App\Support\ApiResponse;
use App\Support\Shopper;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class WishlistController extends Controller
{
    public function __construct(
        private readonly WishlistService $wishlists,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $user = $this->customer($request);

        return ApiResponse::data([
            'source' => 'api',
            'items' => $this->wishlists->listItems($user)->values(),
            'collections' => [],
        ]);
    }

    public function contains(Request $request): JsonResponse
    {
        $user = $this->customer($request);
        $data = $request->validate([
            'product_id' => ['required', 'integer', 'min:1'],
        ]);

        return ApiResponse::data([
            'product_id' => (int) $data['product_id'],
            'saved' => $this->wishlists->contains($user, (int) $data['product_id']),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $user = $this->customer($request);
        $data = $request->validate([
            'product_id' => ['required', 'integer', 'min:1'],
            'product_variant_id' => ['nullable', 'integer', 'min:1'],
        ]);

        $result = $this->wishlists->add(
            $user,
            (int) $data['product_id'],
            isset($data['product_variant_id']) ? (int) $data['product_variant_id'] : null,
        );

        return ApiResponse::data([
            'source' => 'api',
            'active' => $result['active'],
            'item' => $result['item'],
            'items' => $result['items']->values(),
            'collections' => [],
        ], 201);
    }

    public function destroyItem(Request $request, WishlistItem $item): JsonResponse
    {
        $user = $this->customer($request);
        $items = $this->wishlists->removeItem($user, $item);

        return ApiResponse::data([
            'source' => 'api',
            'items' => $items->values(),
            'collections' => [],
        ]);
    }

    public function destroyByProduct(Request $request, int $productId): JsonResponse
    {
        $user = $this->customer($request);
        $items = $this->wishlists->removeByProduct($user, $productId);

        return ApiResponse::data([
            'source' => 'api',
            'items' => $items->values(),
            'collections' => [],
        ]);
    }

    public function sync(Request $request): JsonResponse
    {
        $user = $this->customer($request);
        $data = $request->validate([
            'items' => ['required', 'array', 'max:100'],
            'items.*.product_id' => ['required', 'integer', 'min:1'],
            'items.*.product_variant_id' => ['nullable', 'integer', 'min:1'],
        ]);

        $items = $this->wishlists->syncFromGuest($user, $data['items']);

        return ApiResponse::data([
            'source' => 'api',
            'items' => $items->values(),
            'collections' => [],
        ]);
    }

    private function customer(Request $request): \App\Models\User
    {
        $user = Shopper::customer($request->user());
        abort_unless($user, 403, 'Customer account required.');

        return $user;
    }
}
