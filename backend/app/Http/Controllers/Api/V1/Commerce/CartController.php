<?php

namespace App\Http\Controllers\Api\V1\Commerce;

use App\Http\Controllers\Controller;
use App\Http\Resources\Commerce\CartResource;
use App\Models\CartItem;
use App\Services\Commerce\CartService;
use App\Support\ApiResponse;
use App\Support\Shopper;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CartController extends Controller
{
    public function __construct(
        private readonly CartService $carts,
    ) {}

    public function show(Request $request): JsonResponse
    {
        $cart = $this->carts->resolve($request->header('X-Cart-Token'), Shopper::customer($request->user()));

        return ApiResponse::data(new CartResource($cart->load('items.variant')))
            ->header('X-Cart-Token', $cart->cart_token);
    }

    public function addItem(Request $request): JsonResponse
    {
        $data = $request->validate([
            'product_variant_id' => ['required', 'integer', 'exists:product_variants,id'],
            'quantity' => ['required', 'integer', 'min:1'],
        ]);

        $cart = $this->carts->resolve($request->header('X-Cart-Token'), Shopper::customer($request->user()));
        $cart = $this->carts->addItem($cart, (int) $data['product_variant_id'], (int) $data['quantity']);

        return ApiResponse::data(new CartResource($cart))
            ->header('X-Cart-Token', $cart->cart_token);
    }

    public function updateItem(Request $request, CartItem $item): JsonResponse
    {
        $data = $request->validate([
            'quantity' => ['required', 'integer', 'min:0'],
        ]);

        $cart = $this->carts->resolve($request->header('X-Cart-Token'), Shopper::customer($request->user()));
        $cart = $this->carts->updateItem($cart, $item, (int) $data['quantity']);

        return ApiResponse::data(new CartResource($cart))
            ->header('X-Cart-Token', $cart->cart_token);
    }

    public function removeItem(Request $request, CartItem $item): JsonResponse
    {
        $cart = $this->carts->resolve($request->header('X-Cart-Token'), Shopper::customer($request->user()));
        $cart = $this->carts->removeItem($cart, $item);

        return ApiResponse::data(new CartResource($cart))
            ->header('X-Cart-Token', $cart->cart_token);
    }

    public function applyCoupon(Request $request): JsonResponse
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:64'],
        ]);

        $cart = $this->carts->resolve($request->header('X-Cart-Token'), Shopper::customer($request->user()));
        $cart = $this->carts->applyCoupon($cart, $data['code']);

        return ApiResponse::data(new CartResource($cart))
            ->header('X-Cart-Token', $cart->cart_token);
    }

    public function clearCoupon(Request $request): JsonResponse
    {
        $cart = $this->carts->resolve($request->header('X-Cart-Token'), Shopper::customer($request->user()));
        $cart = $this->carts->clearCoupon($cart);

        return ApiResponse::data(new CartResource($cart))
            ->header('X-Cart-Token', $cart->cart_token);
    }

    public function merge(Request $request): JsonResponse
    {
        $user = Shopper::customer($request->user());
        abort_unless($user, 401);

        $cart = $this->carts->resolve($request->header('X-Cart-Token'), $user);

        return ApiResponse::data(new CartResource($cart->load('items.variant')))
            ->header('X-Cart-Token', $cart->cart_token);
    }
}
