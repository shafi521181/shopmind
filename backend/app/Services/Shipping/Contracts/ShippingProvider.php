<?php

namespace App\Services\Shipping\Contracts;

use App\Models\Order;
use App\Models\Shipment;

interface ShippingProvider
{
    public function code(): string;

    public function isSandbox(): bool;

    /**
     * @param  array{division: string, district: string, postal_code?: string|null}  $address
     */
    public function isServiceable(array $address): bool;

    /**
     * @param  array{division: string, district: string}  $address
     * @return list<array{code: string, label: string, amount_minor: int}>
     */
    public function rates(array $address, int $subtotalMinor = 0): array;

    /**
     * @param  array<string, mixed>  $options
     * @return array{
     *     provider_shipment_id: string,
     *     tracking_number: string|null,
     *     tracking_url: string|null,
     *     meta: array<string, mixed>
     * }
     */
    public function createShipment(Order $order, Shipment $shipment, array $options = []): array;

    /**
     * @return list<array{status_code: string, description: string, location: string|null, occurred_at: string, is_fictional: bool}>
     */
    public function fetchTracking(Shipment $shipment): array;
}
