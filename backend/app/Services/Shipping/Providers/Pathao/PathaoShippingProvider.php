<?php

namespace App\Services\Shipping\Providers\Pathao;

use App\Exceptions\DomainException;
use App\Models\Order;
use App\Models\Shipment;
use App\Services\Commerce\ShippingQuoteService;
use App\Services\Shipping\Contracts\ShippingProvider;

/**
 * Pathao Courier Merchant API adapter.
 * Uses documented Aladdin endpoints only; does not invent live booking behavior.
 */
class PathaoShippingProvider implements ShippingProvider
{
    public function __construct(
        private readonly PathaoClient $client,
        private readonly ShippingQuoteService $quotes,
    ) {}

    public function code(): string
    {
        return 'pathao';
    }

    public function isSandbox(): bool
    {
        return (bool) config('shopmind.shipping_providers.pathao.sandbox', true);
    }

    public function isServiceable(array $address): bool
    {
        return $this->rates($address) !== [];
    }

    public function rates(array $address, int $subtotalMinor = 0): array
    {
        // Checkout fees remain config-driven (SHIP-0); Pathao price-plan is not wired here.
        return $this->quotes->availableMethods($address);
    }

    public function createShipment(Order $order, Shipment $shipment, array $options = []): array
    {
        if (filled($shipment->provider_shipment_id) && ($shipment->shipping_provider === 'pathao' || $shipment->shipping_provider === null)) {
            throw new DomainException(
                'This shipment is already registered with a courier consignment.',
                422,
                'duplicate_courier_booking',
            );
        }

        $address = is_array($order->shipping_address_snapshot) ? $order->shipping_address_snapshot : [];
        $storeId = (int) ($options['store_id'] ?? config('shopmind.shipping_providers.pathao.store_id'));
        if ($storeId < 1) {
            $storeId = $this->resolveStoreId();
        }

        [$cityId, $zoneId] = $this->resolveCityZone($address, $options);

        $recipientName = trim((string) ($address['name'] ?? 'Customer'));
        $recipientPhone = $this->normalizePhone((string) ($address['phone'] ?? ''));
        $recipientAddress = trim(implode(', ', array_filter([
            $address['line1'] ?? null,
            $address['line2'] ?? null,
            $address['area'] ?? null,
            $address['district'] ?? null,
            $address['division'] ?? null,
        ])));

        if (strlen($recipientName) < 3 || strlen($recipientAddress) < 10 || strlen($recipientPhone) !== 11) {
            throw new DomainException(
                'Recipient name, 11-digit phone, and address are required for Pathao booking.',
                422,
                'pathao_address_invalid',
            );
        }

        $quantity = max(1, (int) $order->items()->sum('quantity'));
        $weight = (float) ($options['item_weight'] ?? config('shopmind.shipping_providers.pathao.default_item_weight_kg', 0.5));
        $weight = max(0.5, min(10.0, $weight));

        $amountToCollect = 0;
        if (strtolower((string) $order->payment_method_code) === 'cod') {
            $amountToCollect = max(0, (int) round(((int) $order->total_amount_minor) / 100));
        }

        $senderName = (string) ($options['sender_name'] ?? config('shopmind.shipping_providers.pathao.sender_name', config('app.name', 'ShopMind AI')));
        $senderPhone = $this->normalizePhone((string) ($options['sender_phone'] ?? config('shopmind.shipping_providers.pathao.sender_phone', '')));
        if (strlen($senderPhone) !== 11) {
            throw new DomainException(
                'Pathao sender phone must be configured as an 11-digit BD mobile number.',
                422,
                'pathao_sender_phone_invalid',
            );
        }

        $deliveryType = (int) ($options['delivery_type'] ?? config('shopmind.shipping_providers.pathao.delivery_type', 48));
        $itemType = (int) ($options['item_type'] ?? config('shopmind.shipping_providers.pathao.item_type', 2));

        $body = [
            'store_id' => $storeId,
            'merchant_order_id' => (string) $order->order_number,
            'sender_name' => $senderName,
            'sender_phone' => $senderPhone,
            'recipient_name' => $recipientName,
            'recipient_phone' => $recipientPhone,
            'recipient_address' => $recipientAddress,
            'recipient_city' => $cityId,
            'recipient_zone' => $zoneId,
            'delivery_type' => $deliveryType,
            'item_type' => $itemType,
            'item_quantity' => $quantity,
            'item_weight' => $weight,
            'amount_to_collect' => $amountToCollect,
            'item_description' => 'Order '.$order->order_number,
        ];

        if (! empty($address['line2']) || ! empty($order->customer_note)) {
            $body['special_instruction'] = trim((string) ($address['line2'] ?? $order->customer_note));
        }

        try {
            $created = $this->client->createOrder($body);
        } catch (DomainException $e) {
            // merchant_order_id uniqueness is the documented idempotency lever when Pathao rejects duplicates.
            if ($e->errorCode() === 'pathao_validation_failed' || $e->status() === 422) {
                $message = strtolower($e->getMessage().json_encode($e->errors()));
                if (str_contains($message, 'merchant_order') || str_contains($message, 'already') || str_contains($message, 'duplicate')) {
                    throw new DomainException(
                        'Pathao rejected a duplicate merchant order booking.',
                        422,
                        'duplicate_courier_booking',
                        $e->errors(),
                    );
                }
            }
            throw $e;
        }

        $consignmentId = (string) ($created['consignment_id'] ?? '');
        if ($consignmentId === '' && isset($created['data']) && is_array($created['data'])) {
            $consignmentId = (string) ($created['data']['consignment_id'] ?? '');
        }
        if ($consignmentId === '') {
            throw new DomainException('Pathao did not return a consignment_id.', 502, 'pathao_order_malformed', $created);
        }

        $trackingNumber = (string) ($created['consignment_id'] ?? $consignmentId);
        $orderStatus = (string) ($created['order_status'] ?? $created['order_status_slug'] ?? 'Pending');

        return [
            'provider_shipment_id' => $consignmentId,
            'tracking_number' => $trackingNumber,
            'tracking_url' => null,
            'meta' => [
                'provider' => 'pathao',
                'sandbox' => $this->isSandbox(),
                'merchant_order_id' => (string) ($created['merchant_order_id'] ?? $order->order_number),
                'order_status' => $orderStatus,
                'store_id' => $storeId,
                'recipient_city' => $cityId,
                'recipient_zone' => $zoneId,
                'delivery_fee' => $created['delivery_fee'] ?? null,
                'raw_create' => [
                    'consignment_id' => $consignmentId,
                    'order_status' => $orderStatus,
                ],
            ],
        ];
    }

    public function fetchTracking(Shipment $shipment): array
    {
        $consignmentId = (string) ($shipment->provider_shipment_id ?: $shipment->tracking_number);
        if ($consignmentId === '') {
            throw new DomainException('Shipment has no Pathao consignment id to sync.', 422, 'pathao_missing_consignment');
        }

        $info = $this->client->orderInfo($consignmentId);
        $statusLabel = (string) ($info['order_status'] ?? $info['order_status_slug'] ?? 'unknown');
        $slug = (string) ($info['order_status_slug'] ?? $info['order_status'] ?? 'unknown');
        $mapped = $this->mapStatus($statusLabel, $slug);
        $occurred = (string) ($info['updated_at'] ?? now()->toIso8601String());

        return [[
            'status_code' => $mapped,
            'description' => 'Pathao: '.$statusLabel,
            'location' => null,
            'occurred_at' => $occurred,
            'is_fictional' => false,
        ]];
    }

    /**
     * @param  array<string, mixed>  $address
     * @param  array<string, mixed>  $options
     * @return array{0: int, 1: int}
     */
    private function resolveCityZone(array $address, array $options): array
    {
        $cityId = (int) ($options['recipient_city'] ?? config('shopmind.shipping_providers.pathao.default_city_id', 0));
        $zoneId = (int) ($options['recipient_zone'] ?? config('shopmind.shipping_providers.pathao.default_zone_id', 0));

        if ($cityId > 0 && $zoneId > 0) {
            return [$cityId, $zoneId];
        }

        $cityHint = trim((string) ($address['division'] ?? $address['district'] ?? ''));
        $zoneHint = trim((string) ($address['district'] ?? $address['area'] ?? ''));

        if ($cityId < 1 && $cityHint !== '') {
            foreach ($this->client->cities() as $city) {
                $name = (string) ($city['city_name'] ?? $city['name'] ?? '');
                if ($name !== '' && strcasecmp($name, $cityHint) === 0) {
                    $cityId = (int) ($city['city_id'] ?? $city['id'] ?? 0);
                    break;
                }
            }
            if ($cityId < 1) {
                foreach ($this->client->cities() as $city) {
                    $name = (string) ($city['city_name'] ?? $city['name'] ?? '');
                    if ($name !== '' && str_contains(mb_strtolower($name), mb_strtolower($cityHint))) {
                        $cityId = (int) ($city['city_id'] ?? $city['id'] ?? 0);
                        break;
                    }
                }
            }
        }

        if ($cityId < 1) {
            throw new DomainException(
                'Pathao recipient_city could not be resolved. Set PATHAO_DEFAULT_CITY_ID or pass recipient_city.',
                422,
                'pathao_city_unresolved',
            );
        }

        if ($zoneId < 1 && $zoneHint !== '') {
            foreach ($this->client->zones($cityId) as $zone) {
                $name = (string) ($zone['zone_name'] ?? $zone['name'] ?? '');
                if ($name !== '' && (strcasecmp($name, $zoneHint) === 0 || str_contains(mb_strtolower($name), mb_strtolower($zoneHint)))) {
                    $zoneId = (int) ($zone['zone_id'] ?? $zone['id'] ?? 0);
                    break;
                }
            }
        }

        if ($zoneId < 1) {
            throw new DomainException(
                'Pathao recipient_zone could not be resolved. Set PATHAO_DEFAULT_ZONE_ID or pass recipient_zone.',
                422,
                'pathao_zone_unresolved',
            );
        }

        return [$cityId, $zoneId];
    }

    private function resolveStoreId(): int
    {
        $stores = $this->client->stores();
        foreach ($stores as $store) {
            $id = (int) ($store['store_id'] ?? $store['id'] ?? 0);
            if ($id > 0) {
                return $id;
            }
        }

        throw new DomainException(
            'Pathao store_id is required. Set PATHAO_STORE_ID or create a store in the Pathao merchant panel.',
            422,
            'pathao_store_missing',
        );
    }

    private function normalizePhone(string $phone): string
    {
        $digits = preg_replace('/\D+/', '', $phone) ?? '';
        if (str_starts_with($digits, '880') && strlen($digits) >= 13) {
            $digits = substr($digits, 2);
        }
        if (strlen($digits) === 10 && str_starts_with($digits, '1')) {
            $digits = '0'.$digits;
        }

        return $digits;
    }

    private function mapStatus(string $label, string $slug): string
    {
        $hay = mb_strtolower(trim($label.' '.$slug));
        $hay = str_replace(['_', '-'], ' ', $hay);

        return match (true) {
            str_contains($hay, 'deliver') && str_contains($hay, 'fail') => 'failed',
            str_contains($hay, 'pickup') && str_contains($hay, 'fail') => 'failed',
            str_contains($hay, 'pickup') && str_contains($hay, 'cancel') => 'cancelled',
            str_contains($hay, 'return') => 'returned',
            str_contains($hay, 'partial') => 'partial_delivery',
            str_contains($hay, 'delivered') => 'delivered',
            str_contains($hay, 'out for delivery') || str_contains($hay, 'assigned for delivery') => 'out_for_delivery',
            str_contains($hay, 'in transit') || str_contains($hay, 'sorting') || str_contains($hay, 'last mile') => 'in_transit',
            str_contains($hay, 'picked') => 'picked_up',
            str_contains($hay, 'assigned') || str_contains($hay, 'pickup requested') || str_contains($hay, 'pending') => 'pending',
            str_contains($hay, 'hold') => 'on_hold',
            default => 'unknown',
        };
    }
}
