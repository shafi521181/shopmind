<?php

namespace App\Services\Payments;

use App\Services\Payments\Contracts\PaymentProvider;
use App\Services\Payments\Providers\Bkash\BkashPaymentProvider;
use App\Services\Payments\Providers\SandboxPaymentProvider;
use App\Services\Payments\Providers\SslCommerz\SslCommerzPaymentProvider;
use App\Services\Payments\Providers\UnavailableLivePaymentProvider;

class PaymentProviderManager
{
    public function driver(?string $code = null): PaymentProvider
    {
        $code = $code ?? (string) config('shopmind.payments.default_provider', 'sandbox');

        return match ($code) {
            'sandbox' => app(SandboxPaymentProvider::class),
            'sslcommerz' => $this->sslcommerzOrUnavailable(),
            'bkash' => $this->bkashOrUnavailable(),
            'cod' => app(SandboxPaymentProvider::class), // COD uses dedicated CodService; online init unused
            default => app(SandboxPaymentProvider::class),
        };
    }

    public function isConfigured(string $code): bool
    {
        $settings = app(PaymentSettingsService::class);

        return match ($code) {
            'sandbox' => true,
            'sslcommerz', 'bkash' => $settings->isMethodEnabled($code)
                && $settings->credentialsReady($code),
            default => false,
        };
    }

    private function sslcommerzOrUnavailable(): PaymentProvider
    {
        return $this->isConfigured('sslcommerz')
            ? app(SslCommerzPaymentProvider::class)
            : new UnavailableLivePaymentProvider('sslcommerz');
    }

    private function bkashOrUnavailable(): PaymentProvider
    {
        return $this->isConfigured('bkash')
            ? app(BkashPaymentProvider::class)
            : new UnavailableLivePaymentProvider('bkash');
    }
}
