<?php

namespace App\Services\Shipping;

use App\Exceptions\DomainException;
use App\Services\Shipping\Contracts\ShippingProvider;
use App\Services\Shipping\Providers\Pathao\PathaoShippingProvider;
use App\Services\Shipping\Providers\SandboxShippingProvider;
use App\Services\Shipping\Providers\Steadfast\SteadfastShippingProvider;

class ShippingProviderManager
{
    public function driver(?string $code = null): ShippingProvider
    {
        $code = $code ?? (string) config('shopmind.shipping_providers.default', 'sandbox');

        return match ($code) {
            'sandbox' => app(SandboxShippingProvider::class),
            'pathao' => $this->pathaoOrUnavailable(),
            'steadfast' => $this->steadfastOrUnavailable(),
            default => app(SandboxShippingProvider::class),
        };
    }

    private function pathaoOrUnavailable(): ShippingProvider
    {
        if ($this->pathaoReady()) {
            return app(PathaoShippingProvider::class);
        }

        throw new DomainException(
            'Live shipping provider [pathao] is not configured. Set PATHAO_ENABLED and merchant credentials, or use SHIPPING_PROVIDER=sandbox.',
            503,
            'shipping_provider_unavailable',
        );
    }

    private function steadfastOrUnavailable(): ShippingProvider
    {
        if ($this->steadfastReady()) {
            return app(SteadfastShippingProvider::class);
        }

        throw new DomainException(
            'Live shipping provider [steadfast] is not configured. Set STEADFAST_ENABLED and API keys, or use SHIPPING_PROVIDER=sandbox.',
            503,
            'shipping_provider_unavailable',
        );
    }

    private function pathaoReady(): bool
    {
        return (bool) config('shopmind.shipping_providers.pathao.enabled')
            && filled(config('shopmind.shipping_providers.pathao.client_id'))
            && filled(config('shopmind.shipping_providers.pathao.client_secret'))
            && filled(config('shopmind.shipping_providers.pathao.username'))
            && filled(config('shopmind.shipping_providers.pathao.password'));
    }

    private function steadfastReady(): bool
    {
        return (bool) config('shopmind.shipping_providers.steadfast.enabled')
            && filled(config('shopmind.shipping_providers.steadfast.api_key'))
            && filled(config('shopmind.shipping_providers.steadfast.secret_key'));
    }
}
