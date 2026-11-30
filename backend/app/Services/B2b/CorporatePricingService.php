<?php

namespace App\Services\B2b;

use App\Models\Company;
use App\Models\CorporateContract;
use App\Models\CorporatePriceList;
use App\Models\CorporatePriceListItem;
use App\Models\ProductVariant;

/**
 * Resolve corporate unit prices from price lists / contracts — never invent catalog prices.
 * Never trusts client-submitted unit prices.
 */
class CorporatePricingService
{
    public function __construct(
        private readonly CompanyService $companies,
    ) {}

    /**
     * @return array{unit_price_amount_minor: int, pricing_source: string, currency_code: string, company_id?: int|null}
     */
    public function resolveUnitPrice(Company $company, ProductVariant $variant, int $quantity = 1): array
    {
        $this->companies->assertActive($company);

        $catalogPrice = (int) $variant->price_amount_minor;
        $currency = $variant->currency_code ?? 'BDT';
        $quantity = max(1, $quantity);

        $contract = CorporateContract::query()
            ->where('company_id', $company->id)
            ->where('status', 'active')
            ->where(function ($q) {
                $q->whereNull('starts_at')->orWhere('starts_at', '<=', now());
            })
            ->where(function ($q) {
                $q->whereNull('ends_at')->orWhere('ends_at', '>=', now());
            })
            ->latest('id')
            ->first();

        $priceListId = $contract?->corporate_price_list_id ?? $company->default_price_list_id;
        if ($priceListId) {
            $listActive = CorporatePriceList::query()
                ->whereKey($priceListId)
                ->where('is_active', true)
                ->where(function ($q) {
                    $q->whereNull('starts_at')->orWhere('starts_at', '<=', now());
                })
                ->where(function ($q) {
                    $q->whereNull('ends_at')->orWhere('ends_at', '>=', now());
                })
                ->exists();

            if ($listActive) {
                $item = CorporatePriceListItem::query()
                    ->where('corporate_price_list_id', $priceListId)
                    ->where('product_variant_id', $variant->id)
                    ->where('min_quantity', '<=', $quantity)
                    ->orderByDesc('min_quantity')
                    ->first();

                if ($item) {
                    return [
                        'unit_price_amount_minor' => (int) $item->unit_price_amount_minor,
                        'pricing_source' => $contract ? 'contract' : 'price_list',
                        'currency_code' => $currency,
                        'company_id' => $company->id,
                    ];
                }
            }
        }

        if ($contract && is_array($contract->pricing_rules)) {
            $percent = (int) ($contract->pricing_rules['catalog_percent_off'] ?? 0);
            if ($percent > 0 && $percent < 100) {
                return [
                    'unit_price_amount_minor' => (int) floor($catalogPrice * (100 - $percent) / 100),
                    'pricing_source' => 'contract',
                    'currency_code' => $currency,
                    'company_id' => $company->id,
                ];
            }
        }

        return [
            'unit_price_amount_minor' => $catalogPrice,
            'pricing_source' => 'catalog',
            'currency_code' => $currency,
            'company_id' => $company->id,
        ];
    }

    /**
     * Catalog fallback for guests / non-B2B; corporate rules for eligible buyers.
     *
     * @return array{unit_price_amount_minor: int, pricing_source: string, currency_code: string, company_id: int|null}
     */
    public function resolveForUser(?\App\Models\User $user, ProductVariant $variant, int $quantity = 1): array
    {
        $company = $this->companies->eligibleCompanyForUser($user);
        if (! $company) {
            return [
                'unit_price_amount_minor' => (int) $variant->price_amount_minor,
                'pricing_source' => 'catalog',
                'currency_code' => $variant->currency_code ?? 'BDT',
                'company_id' => null,
            ];
        }

        return $this->resolveUnitPrice($company, $variant, $quantity);
    }

    /**
     * @param  array{code: string, name: string, currency_code?: string}  $data
     */
    public function createPriceList(array $data): CorporatePriceList
    {
        return CorporatePriceList::query()->create([
            'code' => $data['code'],
            'name' => $data['name'],
            'currency_code' => $data['currency_code'] ?? 'BDT',
            'is_active' => true,
            'starts_at' => $data['starts_at'] ?? null,
            'ends_at' => $data['ends_at'] ?? null,
        ]);
    }

    public function upsertPriceListItem(CorporatePriceList $list, int $variantId, int $unitPriceMinor, int $minQty = 1): CorporatePriceListItem
    {
        return CorporatePriceListItem::query()->updateOrCreate(
            [
                'corporate_price_list_id' => $list->id,
                'product_variant_id' => $variantId,
                'min_quantity' => $minQty,
            ],
            ['unit_price_amount_minor' => $unitPriceMinor],
        );
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function createContract(Company $company, array $data): CorporateContract
    {
        return CorporateContract::query()->create([
            'contract_number' => $data['contract_number'] ?? ('CTR-'.strtoupper(\Illuminate\Support\Str::random(8))),
            'company_id' => $company->id,
            'corporate_price_list_id' => $data['corporate_price_list_id'] ?? null,
            'status' => $data['status'] ?? 'active',
            'starts_at' => $data['starts_at'] ?? now(),
            'ends_at' => $data['ends_at'] ?? null,
            'pricing_rules' => $data['pricing_rules'] ?? null,
        ]);
    }
}
