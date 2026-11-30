<?php

namespace App\Services\Commerce;

use App\Exceptions\DomainException;
use App\Models\ShippingMethod;
use App\Models\ShippingZone;
use App\Models\ShippingZoneRate;
use Illuminate\Support\Facades\Schema;

class ShippingQuoteService
{
    /**
     * @param  array{division?: string|null, district?: string|null}  $address
     * @return array{code: string, label: string, amount_minor: int, source?: string, zone_code?: string|null}
     */
    public function quote(string $methodCode, array $address): array
    {
        $method = $this->resolveMethod($methodCode);
        if (! $method['enabled']) {
            throw new DomainException('Shipping method is disabled.', 422, 'shipping_method_disabled');
        }

        $division = trim((string) ($address['division'] ?? ''));
        $district = trim((string) ($address['district'] ?? ''));

        if ($this->zonesConfigured()) {
            $zone = $this->matchZone($division, $district);
            if (! $zone) {
                throw new DomainException(
                    'No shipping zone matches this address.',
                    422,
                    'shipping_zone_unknown',
                );
            }

            $rate = ShippingZoneRate::query()
                ->where('shipping_zone_id', $zone->id)
                ->where('method_code', $methodCode)
                ->where('enabled', true)
                ->first();

            if (! $rate) {
                throw new DomainException(
                    'Shipping method is not available for this zone.',
                    422,
                    'shipping_ineligible',
                );
            }

            return [
                'code' => $methodCode,
                'label' => $method['label'],
                'amount_minor' => (int) $rate->amount_minor,
                'source' => 'zone',
                'zone_code' => $zone->code,
            ];
        }

        return $this->quoteFromConfig($methodCode, $method, $division);
    }

    /**
     * @param  array{division?: string|null, district?: string|null}  $address
     * @return list<array{code: string, label: string, amount_minor: int, source?: string, zone_code?: string|null}>
     */
    public function availableMethods(array $address): array
    {
        $out = [];
        foreach ($this->methodCodes() as $code) {
            try {
                $out[] = $this->quote($code, $address);
            } catch (DomainException) {
                continue;
            }
        }

        return $out;
    }

    /**
     * @return list<array{code: string, label: string, enabled: bool, sort_order: int, source: string}>
     */
    public function catalogMethods(): array
    {
        $config = config('shopmind.commerce.shipping_methods', []);
        $dbRows = $this->methodsTableReady()
            ? ShippingMethod::query()->orderBy('sort_order')->orderBy('id')->get()->keyBy('code')
            : collect();

        $codes = array_unique(array_merge(array_keys($config), $dbRows->keys()->all()));
        $out = [];
        foreach ($codes as $code) {
            $cfg = $config[$code] ?? null;
            $row = $dbRows->get($code);
            $out[] = [
                'code' => (string) $code,
                'label' => (string) ($row?->label ?? $cfg['label'] ?? $code),
                'enabled' => $row ? (bool) $row->enabled : true,
                'sort_order' => (int) ($row?->sort_order ?? 0),
                'source' => $row ? 'database' : 'config',
            ];
        }

        usort($out, fn ($a, $b) => [$a['sort_order'], $a['code']] <=> [$b['sort_order'], $b['code']]);

        return $out;
    }

    public function zonesConfigured(): bool
    {
        if (! $this->zonesTableReady()) {
            return false;
        }

        return ShippingZone::query()->where('enabled', true)->exists();
    }

    /**
     * Deterministic match: district > division > wildcard, then higher priority, then lower id.
     */
    public function matchZone(string $division, string $district): ?ShippingZone
    {
        if (! $this->zonesTableReady()) {
            return null;
        }

        $candidates = ShippingZone::query()
            ->where('enabled', true)
            ->where(function ($query) use ($division, $district): void {
                $query->where(function ($q) use ($district): void {
                    $q->where('match_type', 'district')
                        ->whereRaw('LOWER(match_value) = ?', [mb_strtolower($district)]);
                })->orWhere(function ($q) use ($division): void {
                    $q->where('match_type', 'division')
                        ->whereRaw('LOWER(match_value) = ?', [mb_strtolower($division)]);
                })->orWhere(function ($q): void {
                    $q->where('match_type', 'wildcard')
                        ->whereIn('match_value', ['*', 'all']);
                });
            })
            ->orderByDesc('priority')
            ->orderBy('id')
            ->get();

        if ($candidates->isEmpty()) {
            return null;
        }

        $ranked = $candidates->sortBy(function (ShippingZone $zone) {
            $specificity = match ($zone->match_type) {
                'district' => 0,
                'division' => 1,
                default => 2,
            };

            // Lower tuple wins: specificity, then -priority, then id.
            return sprintf('%d-%06d-%012d', $specificity, 999999 - (int) $zone->priority, (int) $zone->id);
        })->values();

        return $ranked->first();
    }

    /**
     * @return array{code: string, label: string, enabled: bool}
     */
    private function resolveMethod(string $methodCode): array
    {
        if ($this->methodsTableReady()) {
            $row = ShippingMethod::query()->where('code', $methodCode)->first();
            if ($row) {
                return [
                    'code' => $row->code,
                    'label' => $row->label,
                    'enabled' => (bool) $row->enabled,
                ];
            }
        }

        $methods = config('shopmind.commerce.shipping_methods', []);
        if (! isset($methods[$methodCode])) {
            throw new DomainException('Unknown shipping method.', 422, 'invalid_shipping_method');
        }

        return [
            'code' => $methodCode,
            'label' => (string) $methods[$methodCode]['label'],
            'enabled' => true,
        ];
    }

    /**
     * @return list<string>
     */
    private function methodCodes(): array
    {
        $configCodes = array_keys(config('shopmind.commerce.shipping_methods', []));
        if (! $this->methodsTableReady()) {
            return $configCodes;
        }

        $dbCodes = ShippingMethod::query()->orderBy('sort_order')->orderBy('id')->pluck('code')->all();

        return array_values(array_unique(array_merge($configCodes, $dbCodes)));
    }

    /**
     * @param  array{code: string, label: string, enabled: bool}  $method
     * @return array{code: string, label: string, amount_minor: int, source: string, zone_code: null}
     */
    private function quoteFromConfig(string $methodCode, array $method, string $division): array
    {
        $methods = config('shopmind.commerce.shipping_methods', []);
        if (! isset($methods[$methodCode])) {
            throw new DomainException('Unknown shipping method.', 422, 'invalid_shipping_method');
        }

        $cfg = $methods[$methodCode];
        $eligible = $cfg['eligible_divisions'] ?? ['*'];

        if (! in_array('*', $eligible, true) && ! in_array($division, $eligible, true)) {
            throw new DomainException(
                'Shipping method is not eligible for this address.',
                422,
                'shipping_ineligible',
            );
        }

        $amount = strcasecmp($division, 'Dhaka') === 0
            ? (int) ($cfg['dhaka_amount_minor'] ?? $cfg['base_amount_minor'])
            : (int) $cfg['base_amount_minor'];

        return [
            'code' => $methodCode,
            'label' => $method['label'],
            'amount_minor' => $amount,
            'source' => 'config',
            'zone_code' => null,
        ];
    }

    private function zonesTableReady(): bool
    {
        try {
            return Schema::hasTable('shipping_zones');
        } catch (\Throwable) {
            return false;
        }
    }

    private function methodsTableReady(): bool
    {
        try {
            return Schema::hasTable('shipping_methods');
        } catch (\Throwable) {
            return false;
        }
    }
}
