<?php

namespace App\Http\Controllers\Api\V1\Commerce;

use App\Http\Controllers\Controller;
use App\Services\Commerce\AbandonedCart\AbandonedCartRecoveryService;
use App\Support\ApiResponse;
use App\Support\Shopper;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CartRecoveryController extends Controller
{
    public function __construct(
        private readonly AbandonedCartRecoveryService $recovery,
    ) {}

    /**
     * Redeem a single-purpose recovery token.
     * Returns sanitized cart payload + X-Cart-Token; never leaks PII or other carts.
     */
    public function redeem(Request $request): JsonResponse
    {
        $data = $request->validate([
            'token' => ['required', 'string', 'min:32', 'max:128'],
            // When true, merge into current bag if present (default). Storefront may send explicitly.
            'merge' => ['sometimes', 'boolean'],
        ]);

        $currentToken = $request->header('X-Cart-Token');
        $merge = array_key_exists('merge', $data) ? (bool) $data['merge'] : true;
        $actor = Shopper::customer($request->user());

        $result = $this->recovery->redeem(
            $data['token'],
            $actor,
            $merge ? (is_string($currentToken) ? $currentToken : null) : null,
        );

        if (! $result['ok']) {
            return ApiResponse::message($result['message'], $result['status'], [
                'code' => $result['code'],
            ]);
        }

        return ApiResponse::data([
            'resumed' => true,
            'cart_id' => $result['cart_id'],
            'source_cart_id' => $result['source_cart_id'],
            'partial' => $result['partial'],
            'removed' => $result['removed'],
            'adjusted' => $result['adjusted'],
            'warnings' => $result['warnings'],
            'cart' => $result['cart'],
            // cart_token also mirrored in header; included so clients without header access still work.
            'cart_token' => $result['cart_token'],
        ])->header('X-Cart-Token', $result['cart_token']);
    }
}
