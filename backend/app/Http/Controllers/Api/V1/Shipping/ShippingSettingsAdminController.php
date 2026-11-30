<?php

namespace App\Http\Controllers\Api\V1\Shipping;

use App\Exceptions\DomainException;
use App\Http\Controllers\Controller;
use App\Models\ShippingMethod;
use App\Models\ShippingZone;
use App\Models\ShippingZoneRate;
use App\Services\Commerce\ShippingQuoteService;
use App\Services\Shipping\CourierProviderReadinessService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class ShippingSettingsAdminController extends Controller
{
    public function __construct(
        private readonly ShippingQuoteService $quotes,
        private readonly CourierProviderReadinessService $readiness,
    ) {}

    public function overview(): JsonResponse
    {
        $zones = ShippingZone::query()
            ->with(['rates' => fn ($q) => $q->orderBy('method_code')])
            ->orderByDesc('priority')
            ->orderBy('id')
            ->get();

        return ApiResponse::data([
            'methods' => $this->quotes->catalogMethods(),
            'zones' => $zones,
            'config_fallback_active' => ! $this->quotes->zonesConfigured(),
            'config_methods' => config('shopmind.commerce.shipping_methods', []),
            'courier_readiness' => $this->readiness->report(),
        ]);
    }

    /** SHIP-LIVE-1 — MOCKED / CONFIGURED / AUTHORIZED / LIVE_VERIFIED (never secrets). */
    public function readiness(): JsonResponse
    {
        return ApiResponse::data($this->readiness->report());
    }

    public function upsertMethod(Request $request): JsonResponse
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:64', 'alpha_dash'],
            'label' => ['required', 'string', 'max:120'],
            'enabled' => ['required', 'boolean'],
            'sort_order' => ['nullable', 'integer', 'min:0', 'max:9999'],
        ]);

        $allowed = array_keys(config('shopmind.commerce.shipping_methods', []));
        $existing = ShippingMethod::query()->where('code', $data['code'])->exists();
        if (! $existing && ! in_array($data['code'], $allowed, true)) {
            throw new DomainException(
                'Only configured shipping methods (standard/express) can be managed.',
                422,
                'invalid_shipping_method',
            );
        }

        $method = ShippingMethod::query()->updateOrCreate(
            ['code' => $data['code']],
            [
                'label' => $data['label'],
                'enabled' => $data['enabled'],
                'sort_order' => $data['sort_order'] ?? 0,
            ],
        );

        return ApiResponse::data($method);
    }

    public function storeZone(Request $request): JsonResponse
    {
        $data = $this->validateZone($request);
        $this->assertNoConflictingZone($data);

        $zone = ShippingZone::query()->create($data);

        return ApiResponse::data($zone->load('rates'), 201);
    }

    public function updateZone(Request $request, ShippingZone $zone): JsonResponse
    {
        $data = $this->validateZone($request, $zone->id);
        $this->assertNoConflictingZone($data, $zone->id);
        $zone->fill($data)->save();

        return ApiResponse::data($zone->fresh('rates'));
    }

    public function destroyZone(ShippingZone $zone): JsonResponse
    {
        $zone->delete();

        return ApiResponse::data(['deleted' => true]);
    }

    public function syncRates(Request $request, ShippingZone $zone): JsonResponse
    {
        $data = $request->validate([
            'rates' => ['required', 'array', 'min:1'],
            'rates.*.method_code' => ['required', 'string', 'max:64'],
            'rates.*.amount_minor' => ['required', 'integer', 'min:0', 'max:100000000'],
            'rates.*.enabled' => ['required', 'boolean'],
        ]);

        $methodCodes = array_column($data['rates'], 'method_code');
        if (count($methodCodes) !== count(array_unique($methodCodes))) {
            throw new DomainException('Duplicate method_code in rates payload.', 422, 'shipping_rate_conflict');
        }

        foreach ($methodCodes as $code) {
            $this->assertKnownMethodCode($code);
        }

        DB::transaction(function () use ($zone, $data): void {
            $kept = [];
            foreach ($data['rates'] as $row) {
                $rate = ShippingZoneRate::query()->updateOrCreate(
                    [
                        'shipping_zone_id' => $zone->id,
                        'method_code' => $row['method_code'],
                    ],
                    [
                        'amount_minor' => $row['amount_minor'],
                        'enabled' => $row['enabled'],
                    ],
                );
                $kept[] = $rate->id;
            }

            ShippingZoneRate::query()
                ->where('shipping_zone_id', $zone->id)
                ->whereNotIn('id', $kept)
                ->delete();
        });

        return ApiResponse::data($zone->fresh('rates'));
    }

    public function preview(Request $request): JsonResponse
    {
        $data = $request->validate([
            'division' => ['required', 'string', 'max:64'],
            'district' => ['nullable', 'string', 'max:64'],
            'method_code' => ['nullable', 'string', 'max:64'],
        ]);

        $methods = $this->quotes->availableMethods($data);
        $matched = $this->quotes->matchZone(
            trim((string) $data['division']),
            trim((string) ($data['district'] ?? '')),
        );

        $single = null;
        if (! empty($data['method_code'])) {
            try {
                $single = $this->quotes->quote($data['method_code'], $data);
            } catch (DomainException $e) {
                $single = ['error' => $e->getMessage(), 'code' => $e->errorCode()];
            }
        }

        return ApiResponse::data([
            'matched_zone' => $matched,
            'available_methods' => $methods,
            'quote' => $single,
            'config_fallback_active' => ! $this->quotes->zonesConfigured(),
        ]);
    }

    /**
     * @return array{code: string, name: string, match_type: string, match_value: string, priority: int, enabled: bool}
     */
    private function validateZone(Request $request, ?int $ignoreId = null): array
    {
        $data = $request->validate([
            'code' => [
                'required',
                'string',
                'max:64',
                'alpha_dash',
                Rule::unique('shipping_zones', 'code')->ignore($ignoreId),
            ],
            'name' => ['required', 'string', 'max:120'],
            'match_type' => ['required', Rule::in(['division', 'district', 'wildcard'])],
            'match_value' => ['required', 'string', 'max:120'],
            'priority' => ['nullable', 'integer', 'min:0', 'max:999999'],
            'enabled' => ['required', 'boolean'],
        ]);

        $data['match_value'] = trim($data['match_value']);
        $data['priority'] = $data['priority'] ?? 100;

        if ($data['match_type'] === 'wildcard' && ! in_array(strtolower($data['match_value']), ['*', 'all'], true)) {
            throw new DomainException('Wildcard zones must use match_value * or all.', 422, 'shipping_zone_invalid');
        }

        return $data;
    }

    /**
     * @param  array{match_type: string, match_value: string}  $data
     */
    private function assertNoConflictingZone(array $data, ?int $ignoreId = null): void
    {
        $query = ShippingZone::query()
            ->where('match_type', $data['match_type'])
            ->whereRaw('LOWER(match_value) = ?', [mb_strtolower($data['match_value'])]);

        if ($ignoreId) {
            $query->where('id', '!=', $ignoreId);
        }

        if ($query->exists()) {
            throw new DomainException(
                'Another zone already uses this match rule.',
                422,
                'shipping_zone_conflict',
            );
        }
    }

    private function assertKnownMethodCode(string $code): void
    {
        $config = config('shopmind.commerce.shipping_methods', []);
        $inDb = ShippingMethod::query()->where('code', $code)->exists();
        if (! isset($config[$code]) && ! $inDb) {
            throw new DomainException('Unknown shipping method.', 422, 'invalid_shipping_method');
        }
    }
}
