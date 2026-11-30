<?php

namespace App\Http\Controllers\Api\V1\Shipping;

use App\Http\Controllers\Controller;
use App\Models\Shipment;
use App\Services\Shipping\ShippingIntegrationService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ShippingController extends Controller
{
    public function __construct(
        private readonly ShippingIntegrationService $shipping,
    ) {}

    public function serviceability(Request $request): JsonResponse
    {
        $data = $request->validate([
            'division' => ['required', 'string', 'max:64'],
            'district' => ['nullable', 'string', 'max:64'],
            'provider' => ['nullable', 'string'],
        ]);

        $provider = $data['provider'] ?? null;
        $serviceable = $this->shipping->serviceable($data, $provider);
        $rates = $serviceable ? $this->shipping->rates($data, 0, $provider) : [];

        return ApiResponse::data([
            'serviceable' => $serviceable,
            'rates' => $rates,
            'provider' => $provider ?? config('shopmind.shipping_providers.default'),
            'mode_label' => config('shopmind.shipping_providers.sandbox.mode_label'),
        ]);
    }

    public function register(Request $request, Shipment $shipment): JsonResponse
    {
        $data = $request->validate([
            'provider' => ['nullable', 'string'],
        ]);

        $shipment = $this->shipping->registerWithProvider(
            $shipment,
            $data['provider'] ?? null,
            $request->user(),
        );

        return ApiResponse::data([
            'shipment' => $shipment,
            'warning' => $shipment->is_sandbox
                ? 'Sandbox courier — tracking is fictional and not a real consignment.'
                : null,
        ]);
    }

    public function syncTracking(Shipment $shipment): JsonResponse
    {
        $shipment = $this->shipping->syncTracking($shipment);

        return ApiResponse::data([
            'shipment' => $shipment,
            'tracking_is_fictional' => (bool) ($shipment->provider_meta['tracking_is_fictional'] ?? $shipment->is_sandbox),
        ]);
    }

    public function exception(Request $request, Shipment $shipment): JsonResponse
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:64'],
            'note' => ['nullable', 'string'],
        ]);

        return ApiResponse::data(
            $this->shipping->recordDeliveryException($shipment, $data['code'], $data['note'] ?? null, $request->user())
        );
    }
}
