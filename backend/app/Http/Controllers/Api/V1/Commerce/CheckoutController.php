<?php

namespace App\Http\Controllers\Api\V1\Commerce;

use App\Exceptions\DomainException;
use App\Http\Controllers\Controller;
use App\Http\Resources\Commerce\CheckoutSessionResource;
use App\Http\Resources\Commerce\OrderResource;
use App\Models\CheckoutSession;
use App\Services\Commerce\CartService;
use App\Services\Commerce\CheckoutService;
use App\Services\Commerce\ShippingQuoteService;
use App\Support\ApiResponse;
use App\Support\Shopper;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CheckoutController extends Controller
{
    public function __construct(
        private readonly CartService $carts,
        private readonly CheckoutService $checkout,
        private readonly ShippingQuoteService $shipping,
    ) {}

    public function quoteShipping(Request $request): JsonResponse
    {
        $data = $request->validate([
            'division' => ['required', 'string', 'max:64'],
            'district' => ['nullable', 'string', 'max:64'],
        ]);

        return ApiResponse::data($this->shipping->availableMethods($data));
    }

    public function start(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['nullable', 'email'],
            'phone' => ['nullable', 'string', 'max:32'],
            'shipping_address_id' => ['nullable', 'integer', 'exists:addresses,id'],
            'shipping_address' => ['nullable', 'array'],
            'shipping_address.name' => ['required_with:shipping_address', 'string', 'max:255'],
            'shipping_address.phone' => ['required_with:shipping_address', 'string', 'max:32'],
            'shipping_address.line1' => ['required_with:shipping_address', 'string', 'max:255'],
            'shipping_address.district' => ['required_with:shipping_address', 'string', 'max:64'],
            'shipping_address.division' => ['required_with:shipping_address', 'string', 'max:64'],
            'shipping_address.line2' => ['nullable', 'string'],
            'shipping_address.area' => ['nullable', 'string'],
            'shipping_address.postal_code' => ['nullable', 'string'],
            'shipping_address.country_code' => ['nullable', 'string', 'size:2'],
            'billing_address' => ['nullable', 'array'],
            'shipping_method_code' => ['required', 'string', 'max:64'],
            'payment_method_code' => ['required', 'string', 'max:64'],
            'loyalty_points_to_redeem' => ['nullable', 'integer', 'min:0', 'max:10000000'],
            'analytics_consent' => ['nullable', 'boolean'],
            'advertising_consent' => ['nullable', 'boolean'],
            'idempotency_key' => ['nullable', 'string', 'max:128'],
        ]);

        $shopper = Shopper::customer($request->user());
        $cart = $this->carts->resolve($request->header('X-Cart-Token'), $shopper);
        $session = $this->checkout->start($cart, $data, $shopper);

        return ApiResponse::data(new CheckoutSessionResource($session), 201);
    }

    public function show(Request $request, string $checkoutToken): JsonResponse
    {
        $session = CheckoutSession::query()->where('checkout_token', $checkoutToken)->firstOrFail();
        $this->assertCheckoutCaller($request, $session);

        return ApiResponse::data(new CheckoutSessionResource($session));
    }

    public function submit(Request $request, string $checkoutToken): JsonResponse
    {
        $session = CheckoutSession::query()->where('checkout_token', $checkoutToken)->firstOrFail();
        $this->assertCheckoutCaller($request, $session);
        $alreadyPlaced = $session->order_id !== null;
        $order = $this->checkout->submit($session, Shopper::customer($request->user()));

        return ApiResponse::data(new OrderResource($order), $alreadyPlaced ? 200 : 201);
    }

    /**
     * Guests use the unguessable checkout token.
     * A signed-in customer must own the session or present its cart token.
     * A staff session is never enough on its own.
     */
    private function assertCheckoutCaller(Request $request, CheckoutSession $session): void
    {
        $actor = $request->user();
        if ($actor === null) {
            return;
        }

        $session->loadMissing('cart');
        $presented = (string) $request->header('X-Cart-Token');
        $expected = (string) ($session->cart?->cart_token ?? '');
        $tokenMatches = $presented !== '' && $expected !== '' && hash_equals($expected, $presented);
        $shopper = Shopper::customer($actor);

        if ($shopper !== null && ((int) $session->user_id === (int) $shopper->id || $tokenMatches)) {
            return;
        }

        if ($shopper === null && $tokenMatches) {
            return;
        }

        throw new DomainException('Checkout session not found.', 404, 'not_found');
    }
}
