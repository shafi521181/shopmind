<?php

namespace App\Http\Controllers\Api\V1\Fx;

use App\Http\Controllers\Controller;
use App\Services\Fx\CurrencyConversionService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PublicFxController extends Controller
{
    public function __construct(private readonly CurrencyConversionService $fx) {}

    public function currencies(): JsonResponse
    {
        return ApiResponse::data($this->fx->publicCatalog());
    }

    /**
     * Server-side conversion from settlement BDT. Client-supplied rates are ignored.
     */
    public function convert(Request $request): JsonResponse
    {
        $data = $request->validate([
            'amount_minor' => ['required', 'integer', 'min:0'],
            'from' => ['nullable', 'string', 'size:3'],
            'to' => ['required', 'string', 'size:3'],
            // Explicitly reject client-supplied rates / totals.
            'rate' => ['prohibited'],
            'converted_amount_minor' => ['prohibited'],
        ]);

        $from = strtoupper($data['from'] ?? $this->fx->settlementCurrency());
        $to = strtoupper($data['to']);

        if ($from !== $this->fx->settlementCurrency()) {
            return response()->json([
                'message' => 'Only conversion from settlement currency is supported.',
                'code' => 'fx_settlement_only',
            ], 422);
        }

        if (! $this->fx->isSupported($to)) {
            return response()->json([
                'message' => 'Unsupported display currency.',
                'code' => 'fx_unsupported_currency',
            ], 422);
        }

        $result = $this->fx->convertMinor((int) $data['amount_minor'], $from, $to);

        return ApiResponse::data([
            'input' => [
                'amount_minor' => (int) $data['amount_minor'],
                'currency' => $from,
            ],
            'output' => $result,
            'settlement_currency' => $this->fx->settlementCurrency(),
            'display_only' => true,
            'client_rates_trusted' => false,
            'accuracy_status' => config('shopmind.fx.accuracy_status', 'UNVERIFIED'),
            'note' => 'Estimated display conversion. Checkout and payment totals remain in '
                .$this->fx->settlementCurrency().'.',
        ]);
    }
}
