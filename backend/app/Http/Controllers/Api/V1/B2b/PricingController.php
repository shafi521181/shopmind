<?php

namespace App\Http\Controllers\Api\V1\B2b;

use App\Http\Controllers\Controller;
use App\Models\Company;
use App\Models\CorporatePriceList;
use App\Models\ProductVariant;
use App\Services\B2b\CorporatePricingService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PricingController extends Controller
{
    public function __construct(
        private readonly CorporatePricingService $pricing,
    ) {}

    public function storePriceList(Request $request): JsonResponse
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:64', 'unique:corporate_price_lists,code'],
            'name' => ['required', 'string', 'max:120'],
            'currency_code' => ['nullable', 'string', 'size:3'],
            'starts_at' => ['nullable', 'date'],
            'ends_at' => ['nullable', 'date'],
        ]);

        return ApiResponse::data($this->pricing->createPriceList($data), 201);
    }

    public function upsertItem(Request $request, CorporatePriceList $priceList): JsonResponse
    {
        $data = $request->validate([
            'product_variant_id' => ['required', 'integer', 'exists:product_variants,id'],
            'unit_price_amount_minor' => ['required', 'integer', 'min:0'],
            'min_quantity' => ['nullable', 'integer', 'min:1'],
        ]);

        return ApiResponse::data($this->pricing->upsertPriceListItem(
            $priceList,
            (int) $data['product_variant_id'],
            (int) $data['unit_price_amount_minor'],
            (int) ($data['min_quantity'] ?? 1),
        ), 201);
    }

    public function storeContract(Request $request, Company $company): JsonResponse
    {
        $data = $request->validate([
            'contract_number' => ['nullable', 'string', 'max:64'],
            'corporate_price_list_id' => ['nullable', 'integer', 'exists:corporate_price_lists,id'],
            'status' => ['nullable', 'string', 'in:draft,active,expired,cancelled'],
            'starts_at' => ['nullable', 'date'],
            'ends_at' => ['nullable', 'date'],
            'pricing_rules' => ['nullable', 'array'],
        ]);

        return ApiResponse::data($this->pricing->createContract($company, $data), 201);
    }

    public function resolve(Request $request, Company $company): JsonResponse
    {
        $data = $request->validate([
            'product_variant_id' => ['required', 'integer', 'exists:product_variants,id'],
            'quantity' => ['nullable', 'integer', 'min:1'],
        ]);

        $variant = ProductVariant::query()->findOrFail($data['product_variant_id']);

        return ApiResponse::data($this->pricing->resolveUnitPrice(
            $company,
            $variant,
            (int) ($data['quantity'] ?? 1),
        ));
    }
}
