<?php

namespace App\Services\Shipping\Providers\Steadfast;

use App\Exceptions\DomainException;
use App\Models\Order;
use App\Models\Shipment;
use App\Services\Commerce\ShippingQuoteService;
use App\Services\Shipping\Contracts\ShippingProvider;

/**
 * SteadFast Courier Merchant API adapter (Packzy portal).
 * Uses documented create_order + status_by_* endpoints only.
 */
class SteadfastShippingProvider implements ShippingProvider
{
    public function __construct(
        private readonly SteadfastClient $client,
        private readonly ShippingQuoteService $quotes,
    ) {}

    public function code(): string
    {
        return 'steadfast';
    }

    public function isSandbox(): bool
    {
        // Official docs expose one portal host; sandbox flag marks non-production credential use.
        return (bool) config('shopmind.shipping_providers.steadfast.sandbox', true);
    }

    public function isServiceable(array $address): bool
    {
        return $this->rates($address) !== [];
    }

    public function rates(array $address, int $subtotalMinor = 0): array
    {
        // Checkout fees remain config-driven (SHIP-0); no Steadfast rate shopping here.
        return $this->quotes->availableMethods($address);
    }

    public function createShipment(Order $order, Shipment $shipment, array $options = []): array
    {
        if (filled($shipment->provider_shipment_id) && ($shipment->shipping_provider === 'steadfast' || $shipment->shipping_provider === null)) {
            throw new DomainException(
                'This shipment is already registered with a courier consignment.',
                422,
                'duplicate_courier_booking',
            );
        }

        $address = is_array($order->shipping_address_snapshot) ? $order->shipping_address_snapshot : [];
        $recipientName = trim((string) ($address['name'] ?? 'Customer'));
        $recipientPhone = $this->normalizePhone((string) ($address['phone'] ?? ''));
        $recipientAddress = trim(implode(', ', array_filter([
            $address['line1'] ?? null,
            $address['line2'] ?? null,
            $address['area'] ?? null,
            $address['district'] ?? null,
            $address['division'] ?? null,
        ])));

        if ($recipientName === '' || $recipientAddress === '' || strlen($recipientPhone) !== 11) {
            throw new DomainException(
                'Recipient name, 11-digit phone, and address are required for Steadfast booking.',
                422,
                'steadfast_address_invalid',
            );
        }

        $codAmount = 0;
        if (strtolower((string) $order->payment_method_code) === 'cod') {
            $codAmount = max(0, (int) round(((int) $order->total_amount_minor) / 100));
        }

        $body = [
            'invoice' => (string) $order->order_number,
            'recipient_name' => mb_substr($recipientName, 0, 100),
            'recipient_phone' => $recipientPhone,
            'recipient_address' => mb_substr($recipientAddress, 0, 490),
            'cod_amount' => $codAmount,
            'item_description' => mb_substr('Order '.$order->order_number, 0, 255),
        ];

        $guestEmail = $order->getAttribute('guest_email');
        if (is_string($guestEmail) && $guestEmail !== '') {
            $body['recipient_email'] = $guestEmail;
        }

        $note = trim((string) ($address['line2'] ?? $order->getAttribute('customer_note') ?? ''));
        if ($note !== '') {
            $body['note'] = mb_substr($note, 0, 480);
        }

        try {
            $created = $this->client->createOrder($body);
        } catch (DomainException $e) {
            if ($e->errorCode() === 'steadfast_validation_failed' || $e->errorCode() === 'steadfast_api_error') {
                $message = strtolower($e->getMessage().json_encode($e->errors()));
                if (str_contains($message, 'invoice') && (str_contains($message, 'exist') || str_contains($message, 'already') || str_contains($message, 'unique') || str_contains($message, 'duplicate'))) {
                    throw new DomainException(
                        'Steadfast rejected a duplicate invoice booking.',
                        422,
                        'duplicate_courier_booking',
                        $e->errors(),
                    );
                }
            }
            throw $e;
        }

        $consignmentId = (string) ($created['consignment_id'] ?? '');
        $trackingCode = (string) ($created['tracking_code'] ?? '');
        if ($consignmentId === '') {
            throw new DomainException('Steadfast did not return a consignment_id.', 502, 'steadfast_order_malformed', $created);
        }

        $trackingUrl = null;
        if (! empty($created['tracking_link']) && is_string($created['tracking_link'])) {
            $trackingUrl = $created['tracking_link'];
        }

        return [
            'provider_shipment_id' => $consignmentId,
            'tracking_number' => $trackingCode !== '' ? $trackingCode : $consignmentId,
            'tracking_url' => $trackingUrl,
            'meta' => [
                'provider' => 'steadfast',
                'sandbox' => $this->isSandbox(),
                'invoice' => (string) ($created['invoice'] ?? $order->order_number),
                'tracking_code' => $trackingCode,
                'order_status' => (string) ($created['status'] ?? 'in_review'),
                'cod_amount' => $created['cod_amount'] ?? $codAmount,
                'raw_create' => [
                    'consignment_id' => $consignmentId,
                    'tracking_code' => $trackingCode,
                    'status' => $created['status'] ?? null,
                ],
            ],
        ];
    }

    public function fetchTracking(Shipment $shipment): array
    {
        $consignmentId = (string) ($shipment->provider_shipment_id ?? '');
        $trackingCode = (string) ($shipment->tracking_number ?? '');
        $invoice = (string) (($shipment->provider_meta['invoice'] ?? null) ?: ($shipment->order?->order_number ?? ''));

        if ($consignmentId !== '') {
            $payload = $this->client->statusByConsignmentId($consignmentId);
        } elseif ($trackingCode !== '') {
            $payload = $this->client->statusByTrackingCode($trackingCode);
        } elseif ($invoice !== '') {
            $payload = $this->client->statusByInvoice($invoice);
        } else {
            throw new DomainException('Shipment has no Steadfast consignment, tracking code, or invoice to sync.', 422, 'steadfast_missing_identifier');
        }

        $status = (string) ($payload['delivery_status'] ?? $payload['status'] ?? 'unknown');
        // Numeric business/http echoes are not delivery statuses.
        if (is_numeric($status)) {
            $status = 'unknown';
        }

        return [[
            'status_code' => $this->mapStatus($status),
            'description' => 'Steadfast: '.$status,
            'location' => null,
            'occurred_at' => now()->toIso8601String(),
            'is_fictional' => false,
        ]];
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

    private function mapStatus(string $status): string
    {
        $hay = strtolower(trim(str_replace(['-', ' '], '_', $status)));

        return match (true) {
            $hay === 'delivered' => 'delivered',
            str_contains($hay, 'partial_delivered') || $hay === 'partial_delivered' => 'partial_delivery',
            str_contains($hay, 'delivered_approval') => 'delivered_pending_approval',
            str_contains($hay, 'cancel') && str_contains($hay, 'return') => 'returning',
            str_contains($hay, 'cancelled') || $hay === 'cancel' => 'cancelled',
            str_contains($hay, 'return') => 'returned',
            $hay === 'hold' || str_contains($hay, 'hold') => 'on_hold',
            $hay === 'in_review' || $hay === 'pending' => 'pending',
            str_contains($hay, 'unknown') => 'unknown',
            default => $hay !== '' ? $hay : 'unknown',
        };
    }
}
