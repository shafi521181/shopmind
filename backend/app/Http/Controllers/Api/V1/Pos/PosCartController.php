<?php

namespace App\Http\Controllers\Api\V1\Pos;

use App\Enums\UserStatus;
use App\Enums\UserType;
use App\Exceptions\DomainException;
use App\Http\Controllers\Controller;
use App\Models\PosCart;
use App\Models\PosCartLine;
use App\Models\PosRegister;
use App\Models\PosShift;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\User;
use App\Services\Pos\PosCartService;
use App\Services\Pos\PosCatalogService;
use App\Services\Pos\PosPresenter;
use App\Services\Pos\PosSaleService;
use App\Support\ApiResponse;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PosCartController extends Controller
{
    public function __construct(
        private readonly PosCartService $carts,
        private readonly PosSaleService $sales,
        private readonly PosCatalogService $catalog,
        private readonly PosPresenter $presenter,
    ) {}

    public function open(Request $request, PosShift $shift): JsonResponse
    {
        $cart = $this->carts->openCart($shift, $request->user());

        return ApiResponse::data($this->presenter->cart($this->carts->recalculate($cart), $request->user()), 201);
    }

    public function lookup(Request $request, PosShift $shift): JsonResponse
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:64'],
        ]);

        $result = $this->carts->lookupSku($data['code'], $shift);
        $variant = $result['variant'];

        return ApiResponse::data([
            'variant' => $variant->only(['id', 'product_id', 'sku', 'barcode', 'name', 'price_amount_minor', 'compare_at_amount_minor']),
            'product_name' => $variant->product?->name,
            'variant_label' => $this->catalog->variantLabel($variant),
            'available' => $result['available'],
            'sellable' => $result['sellable'],
            'out_of_stock' => (bool) ($result['out_of_stock'] ?? $result['available'] < 1),
            'warehouse_id' => $result['warehouse_id'],
        ]);
    }

    public function products(Request $request, PosShift $shift): JsonResponse
    {
        $filters = $request->validate([
            'q' => ['nullable', 'string', 'max:120'],
            'category_id' => ['nullable', 'integer', 'min:1'],
            'brand_id' => ['nullable', 'integer', 'min:1'],
            'page' => ['nullable', 'integer', 'min:1'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:48'],
        ]);

        return ApiResponse::data($this->catalog->search($filters, $this->carts->warehouseIdFor($shift)));
    }

    public function product(PosShift $shift, Product $product): JsonResponse
    {
        if ($product->status?->value !== 'published') {
            throw new DomainException('Product is not available for sale.', 404, 'product_unavailable');
        }

        return ApiResponse::data($this->catalog->productDetail($product, $this->carts->warehouseIdFor($shift)));
    }

    public function filters(): JsonResponse
    {
        return ApiResponse::data($this->catalog->filters());
    }

    public function paymentMethods(): JsonResponse
    {
        return ApiResponse::data($this->sales->paymentMethods());
    }

    /**
     * Minimal, masked customer lookup for attaching a registered customer to a sale.
     */
    public function customers(Request $request): JsonResponse
    {
        $data = $request->validate([
            'q' => ['required', 'string', 'min:2', 'max:120'],
        ]);
        $term = trim($data['q']);
        $like = '%'.str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $term).'%';
        $digits = (string) preg_replace('/\D+/', '', $term);

        $users = User::query()
            ->where('type', UserType::Customer)
            ->where('status', UserStatus::Active)
            ->where(function (Builder $q) use ($like, $digits) {
                $q->where('name', 'like', $like)
                    ->orWhere('email', 'like', $like);
                if (strlen($digits) >= 4) {
                    $q->orWhere('phone', 'like', '%'.$digits.'%');
                }
            })
            ->orderBy('name')
            ->limit(8)
            ->get(['id', 'name', 'email', 'phone']);

        return ApiResponse::data($users->map(fn (User $u) => $this->presenter->customer($u))->values());
    }

    public function heldCarts(Request $request, PosRegister $register): JsonResponse
    {
        $carts = PosCart::query()
            ->where('status', 'held')
            ->where(function (Builder $q) use ($register) {
                $q->where('pos_register_id', $register->id)
                    ->orWhereHas('shift', fn (Builder $s) => $s->where('pos_register_id', $register->id));
            })
            ->with(['customer', 'cashier:id,name'])
            ->withCount('lines')
            ->orderByDesc('held_at')
            ->limit(50)
            ->get();

        return ApiResponse::data($carts->map(fn (PosCart $c) => [
            'id' => $c->id,
            'cart_ref' => $c->cart_ref,
            'hold_label' => $c->hold_label,
            'held_at' => $c->held_at?->toIso8601String(),
            'line_count' => (int) $c->lines_count,
            'total_amount_minor' => (int) $c->total_amount_minor,
            'customer' => $c->customer ? PosPresenter::receiptCustomerName($c->customer) : null,
            'cashier' => $c->cashier?->name,
        ])->values());
    }

    public function show(Request $request, PosCart $cart): JsonResponse
    {
        $cart = $cart->isOpen() ? $this->carts->recalculate($cart) : $cart;

        return ApiResponse::data($this->presenter->cart($cart, $request->user()));
    }

    public function addLine(Request $request, PosCart $cart): JsonResponse
    {
        $data = $request->validate([
            'code' => ['required_without:product_variant_id', 'nullable', 'string', 'max:64'],
            'product_variant_id' => ['required_without:code', 'nullable', 'integer', 'min:1'],
            'quantity' => ['required', 'integer', 'min:1', 'max:9999'],
        ]);

        $shift = $this->openShiftFor($cart);
        if (! empty($data['product_variant_id'])) {
            $variant = ProductVariant::query()->with('product')->find((int) $data['product_variant_id']);
            if (! $variant) {
                throw new DomainException('Variant not found.', 404, 'sku_not_found');
            }
            $updated = $this->carts->addVariant($cart, $variant, (int) $data['quantity'], $shift);
        } else {
            $updated = $this->carts->addLine($cart, (string) $data['code'], (int) $data['quantity'], $shift);
        }

        return ApiResponse::data($this->presenter->cart($updated, $request->user()));
    }

    public function updateLine(Request $request, PosCart $cart, PosCartLine $line): JsonResponse
    {
        $data = $request->validate([
            'quantity' => ['required', 'integer', 'min:1', 'max:9999'],
        ]);

        $updated = $this->carts->updateLineQuantity($cart, $line, (int) $data['quantity'], $this->openShiftFor($cart));

        return ApiResponse::data($this->presenter->cart($updated, $request->user()));
    }

    public function removeLine(Request $request, PosCart $cart, PosCartLine $line): JsonResponse
    {
        $this->openShiftFor($cart);

        return ApiResponse::data($this->presenter->cart($this->carts->removeLine($cart, $line), $request->user()));
    }

    public function clear(Request $request, PosCart $cart): JsonResponse
    {
        $this->openShiftFor($cart);

        return ApiResponse::data($this->presenter->cart($this->carts->clear($cart, $request->user()), $request->user()));
    }

    public function setCustomer(Request $request, PosCart $cart): JsonResponse
    {
        $data = $request->validate([
            'customer_user_id' => ['nullable', 'integer', 'min:1'],
        ]);
        $this->openShiftFor($cart);

        $customer = null;
        if (! empty($data['customer_user_id'])) {
            $customer = User::query()->find((int) $data['customer_user_id']);
            if (! $customer) {
                throw new DomainException('Customer not found.', 404, 'customer_not_found');
            }
        }

        return ApiResponse::data($this->presenter->cart($this->carts->assignCustomer($cart, $customer), $request->user()));
    }

    public function applyCoupon(Request $request, PosCart $cart): JsonResponse
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:64'],
        ]);
        $this->openShiftFor($cart);

        return ApiResponse::data($this->presenter->cart($this->carts->applyCoupon($cart, $data['code']), $request->user()));
    }

    public function removeCoupon(Request $request, PosCart $cart): JsonResponse
    {
        $this->openShiftFor($cart);

        return ApiResponse::data($this->presenter->cart($this->carts->removeCoupon($cart), $request->user()));
    }

    public function applyManualDiscount(Request $request, PosCart $cart): JsonResponse
    {
        $data = $request->validate([
            'type' => ['required', 'in:fixed,percent'],
            'value' => ['required', 'integer', 'min:1'],
            'reason' => ['required', 'string', 'max:255'],
        ]);
        $this->openShiftFor($cart);

        $updated = $this->carts->applyManualDiscount($cart, $data['type'], (int) $data['value'], $data['reason'], $request->user());

        return ApiResponse::data($this->presenter->cart($updated, $request->user()));
    }

    public function removeManualDiscount(Request $request, PosCart $cart): JsonResponse
    {
        $this->openShiftFor($cart);

        return ApiResponse::data($this->presenter->cart($this->carts->removeManualDiscount($cart, $request->user()), $request->user()));
    }

    public function hold(Request $request, PosCart $cart): JsonResponse
    {
        $data = $request->validate([
            'label' => ['nullable', 'string', 'max:80'],
        ]);

        return ApiResponse::data($this->presenter->cart($this->carts->hold($cart, $data['label'] ?? null, $request->user()), $request->user()));
    }

    public function resume(Request $request, PosCart $cart): JsonResponse
    {
        $data = $request->validate([
            'pos_shift_id' => ['required', 'integer', 'exists:pos_shifts,id'],
        ]);
        $shift = PosShift::query()->with('register')->findOrFail((int) $data['pos_shift_id']);

        return ApiResponse::data($this->presenter->cart($this->carts->resume($cart, $shift, $request->user()), $request->user()));
    }

    public function void(Request $request, PosCart $cart): JsonResponse
    {
        return ApiResponse::data($this->presenter->cart($this->carts->void($cart, $request->user()), $request->user()));
    }

    public function checkout(Request $request, PosCart $cart): JsonResponse
    {
        $data = $request->validate([
            'payment_method' => ['required', 'string', 'max:32'],
            'amount_tendered_minor' => ['nullable', 'integer', 'min:0'],
            'idempotency_key' => ['nullable', 'string', 'max:120'],
            'expected_total_amount_minor' => ['nullable', 'integer', 'min:0'],
        ]);

        $shift = $cart->shift()->with('register')->firstOrFail();

        return ApiResponse::data($this->sales->checkout($cart, $shift, $data, $request->user()), 201);
    }

    private function openShiftFor(PosCart $cart): PosShift
    {
        $shift = $cart->shift()->with('register')->firstOrFail();
        if (! $shift->isOpen()) {
            throw new DomainException('Shift is closed. Open a shift to continue selling.', 422, 'shift_closed');
        }

        return $shift;
    }
}
