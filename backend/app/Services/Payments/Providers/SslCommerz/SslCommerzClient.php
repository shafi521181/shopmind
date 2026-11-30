<?php

namespace App\Services\Payments\Providers\SslCommerz;

use App\Exceptions\DomainException;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;

/**
 * Thin HTTP client for SSLCommerz v4 REST endpoints (official developer.sslcommerz.com/doc/v4).
 */
class SslCommerzClient
{
    public function baseUrl(): string
    {
        return (bool) config('shopmind.payments.sslcommerz.sandbox', true)
            ? 'https://sandbox.sslcommerz.com'
            : 'https://securepay.sslcommerz.com';
    }

    /**
     * @param  array<string, mixed>  $fields
     * @return array<string, mixed>
     */
    public function initiateSession(array $fields): array
    {
        try {
            $response = Http::asForm()
                ->timeout((int) config('shopmind.payments.sslcommerz.timeout_seconds', 30))
                ->post($this->baseUrl().'/gwprocess/v4/api.php', $fields);
        } catch (ConnectionException $e) {
            throw new DomainException(
                'SSLCommerz session initiation timed out or could not connect.',
                504,
                'sslcommerz_timeout',
            );
        }

        if (! $response->successful()) {
            throw new DomainException('SSLCommerz session initiation failed.', 502, 'sslcommerz_initiate_failed');
        }

        $json = $response->json();
        if (! is_array($json)) {
            throw new DomainException('SSLCommerz returned an invalid response.', 502, 'sslcommerz_invalid_response');
        }

        return $json;
    }

    /**
     * Order validation API — authoritative capture check (never trust browser redirect alone).
     *
     * @return array<string, mixed>
     */
    public function validateOrder(string $valId): array
    {
        try {
            $response = Http::timeout((int) config('shopmind.payments.sslcommerz.timeout_seconds', 30))
                ->get($this->baseUrl().'/validator/api/validationserverAPI.php', [
                    'val_id' => $valId,
                    'store_id' => config('shopmind.payments.sslcommerz.store_id'),
                    'store_passwd' => config('shopmind.payments.sslcommerz.store_password'),
                    'format' => 'json',
                    'v' => 1,
                ]);
        } catch (ConnectionException $e) {
            throw new DomainException(
                'SSLCommerz validation timed out or could not connect.',
                504,
                'sslcommerz_timeout',
            );
        }

        if (! $response->successful()) {
            throw new DomainException('SSLCommerz validation request failed.', 502, 'sslcommerz_validate_failed');
        }

        $json = $response->json();
        if (! is_array($json)) {
            throw new DomainException('SSLCommerz validation returned invalid JSON.', 502, 'sslcommerz_invalid_response');
        }

        return $json;
    }

    /**
     * @return array<string, mixed>
     */
    public function queryByTranId(string $tranId): array
    {
        $response = Http::timeout((int) config('shopmind.payments.sslcommerz.timeout_seconds', 30))
            ->get($this->baseUrl().'/validator/api/merchantTransIDvalidationAPI.php', [
                'tran_id' => $tranId,
                'store_id' => config('shopmind.payments.sslcommerz.store_id'),
                'store_passwd' => config('shopmind.payments.sslcommerz.store_password'),
                'format' => 'json',
            ]);

        if (! $response->successful()) {
            throw new DomainException('SSLCommerz query failed.', 502, 'sslcommerz_query_failed');
        }

        $json = $response->json();

        return is_array($json) ? $json : [];
    }

    /**
     * @return array<string, mixed>
     */
    public function refund(string $bankTranId, string $refundTransId, string $amountMajor, string $remarks): array
    {
        $response = Http::timeout((int) config('shopmind.payments.sslcommerz.timeout_seconds', 30))
            ->get($this->baseUrl().'/validator/api/merchantTransIDvalidationAPI.php', [
                'bank_tran_id' => $bankTranId,
                'refund_trans_id' => $refundTransId,
                'refund_amount' => $amountMajor,
                'refund_remarks' => $remarks,
                'store_id' => config('shopmind.payments.sslcommerz.store_id'),
                'store_passwd' => config('shopmind.payments.sslcommerz.store_password'),
                'format' => 'json',
                'v' => 1,
            ]);

        if (! $response->successful()) {
            throw new DomainException('SSLCommerz refund request failed.', 502, 'sslcommerz_refund_failed');
        }

        $json = $response->json();

        return is_array($json) ? $json : [];
    }
}
