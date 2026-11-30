<?php

namespace App\Http\Controllers\Api\V1\B2b;

use App\Http\Controllers\Controller;
use App\Models\ProductVariant;
use App\Services\B2b\CompanyService;
use App\Services\B2b\CorporatePricingService;
use App\Support\ApiResponse;
use App\Support\Shopper;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Customer-facing B2B eligibility + quote — never exposes other companies' price lists.
 */
class StorefrontB2bController extends Controller
{
    public function __construct(
        private readonly CompanyService $companies,
        private readonly CorporatePricingService $pricing,
    ) {}

    public function status(Request $request): JsonResponse
    {
        $shopper = Shopper::customer($request->user());
        $company = $this->companies->eligibleCompanyForUser($shopper);

        return ApiResponse::data([
            'eligible' => $company !== null,
            'company' => $company ? [
                'id' => $company->id,
                'name' => $company->name,
                'status' => $company->status,
            ] : null,
        ]);
    }

    public function quote(Request $request): JsonResponse
    {
        $shopper = Shopper::customer($request->user());
        $data = $request->validate([
            'product_variant_id' => ['required', 'integer', 'exists:product_variants,id'],
            'quantity' => ['nullable', 'integer', 'min:1', 'max:100000'],
        ]);

        $variant = ProductVariant::query()->findOrFail($data['product_variant_id']);
        $resolved = $this->pricing->resolveForUser(
            $shopper,
            $variant,
            (int) ($data['quantity'] ?? 1),
        );

        return ApiResponse::data([
            'product_variant_id' => $variant->id,
            'quantity' => (int) ($data['quantity'] ?? 1),
            'catalog_unit_price_amount_minor' => (int) $variant->price_amount_minor,
            'unit_price_amount_minor' => $resolved['unit_price_amount_minor'],
            'pricing_source' => $resolved['pricing_source'],
            'currency_code' => $resolved['currency_code'],
            'company_id' => $resolved['company_id'] ?? null,
        ]);
    }
}
