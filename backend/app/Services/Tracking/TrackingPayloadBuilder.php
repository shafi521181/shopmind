<?php

namespace App\Services\Tracking;

use App\Models\Order;

/**
 * Builds GA4 / Meta payloads from trusted order + catalog snapshots.
 * Never includes emails, phones, addresses, or payment tokens.
 */
class TrackingPayloadBuilder
{
    public function purchaseEventId(Order $order): string
    {
        return hash('sha256', 'purchase|'.$order->order_number);
    }

    public function browserEventId(string $eventName, string $seed): string
    {
        return hash('sha256', $eventName.'|'.$seed);
    }

    /**
     * @return array{currency: string, value: float, transaction_id: string, items: list<array<string, mixed>>}
     */
    public function commerceItemsFromOrder(Order $order): array
    {
        $order->loadMissing('items');
        $items = [];
        foreach ($order->items as $item) {
            $items[] = [
                'item_id' => (string) ($item->sku ?: $item->product_variant_id),
                'item_name' => (string) $item->name_snapshot,
                'quantity' => (int) $item->quantity,
                'price' => round(((int) $item->unit_price_amount_minor) / 100, 2),
            ];
        }

        return [
            'currency' => (string) $order->currency_code,
            'value' => round(((int) $order->total_amount_minor) / 100, 2),
            'transaction_id' => (string) $order->order_number,
            'items' => $items,
        ];
    }

    /**
     * @param  array{currency: string, value: float, transaction_id: string, items: list<array<string, mixed>>}  $commerce
     * @return array<string, mixed>
     */
    public function ga4Purchase(Order $order, string $eventId, array $commerce): array
    {
        return [
            'client_id' => 'server.'.$order->id,
            'events' => [[
                'name' => 'purchase',
                'params' => [
                    'engagement_time_msec' => 1,
                    'currency' => $commerce['currency'],
                    'value' => $commerce['value'],
                    'transaction_id' => $commerce['transaction_id'],
                    'event_id' => $eventId,
                    'items' => array_map(fn (array $i) => [
                        'item_id' => $i['item_id'],
                        'item_name' => $i['item_name'],
                        'quantity' => $i['quantity'],
                        'price' => $i['price'],
                    ], $commerce['items']),
                ],
            ]],
        ];
    }

    /**
     * @param  array{currency: string, value: float, transaction_id: string, items: list<array<string, mixed>>}  $commerce
     * @return array<string, mixed>
     */
    public function metaPurchase(Order $order, string $eventId, array $commerce): array
    {
        return [
            'data' => [[
                'event_name' => 'Purchase',
                'event_time' => ($order->placed_at ?? now())->getTimestamp(),
                'event_id' => $eventId,
                'action_source' => 'website',
                'user_data' => [
                    // No raw PII — opaque order-scoped external id only.
                    'external_id' => [hash('sha256', 'order|'.$order->order_number)],
                ],
                'custom_data' => [
                    'currency' => $commerce['currency'],
                    'value' => $commerce['value'],
                    'order_id' => $commerce['transaction_id'],
                    'contents' => array_map(fn (array $i) => [
                        'id' => $i['item_id'],
                        'quantity' => $i['quantity'],
                        'item_price' => $i['price'],
                    ], $commerce['items']),
                    'content_type' => 'product',
                    'num_items' => array_sum(array_column($commerce['items'], 'quantity')),
                ],
            ]],
        ];
    }

    /**
     * @param  array<string, mixed>  $input
     * @return array{event_name: string, event_id: string, ga4: array<string, mixed>, meta: array<string, mixed>}
     */
    public function browserCatalogEvent(string $eventName, array $input): array
    {
        $allowed = ['view_item', 'view_item_list', 'select_item', 'add_to_cart', 'begin_checkout'];
        if (! in_array($eventName, $allowed, true)) {
            throw new \InvalidArgumentException('Unsupported browser tracking event.');
        }

        $currency = (string) ($input['currency'] ?? 'BDT');
        $items = [];
        foreach ((array) ($input['items'] ?? []) as $row) {
            if (! is_array($row)) {
                continue;
            }
            $id = (string) ($row['item_id'] ?? $row['id'] ?? '');
            if ($id === '') {
                continue;
            }
            $items[] = [
                'item_id' => $id,
                'item_name' => (string) ($row['item_name'] ?? $row['name'] ?? $id),
                'quantity' => max(1, (int) ($row['quantity'] ?? 1)),
                'price' => isset($row['price']) ? round((float) $row['price'], 2) : null,
            ];
        }

        $value = isset($input['value']) ? round((float) $input['value'], 2) : null;
        $seed = (string) ($input['event_id_seed'] ?? ($eventName.'|'.($items[0]['item_id'] ?? 'x').'|'.microtime(true)));
        $eventId = (string) ($input['event_id'] ?? $this->browserEventId($eventName, $seed));

        $ga4Params = array_filter([
            'currency' => $currency,
            'value' => $value,
            'item_list_id' => $input['item_list_id'] ?? null,
            'item_list_name' => $input['item_list_name'] ?? null,
            'event_id' => $eventId,
            'items' => array_map(fn (array $i) => array_filter($i, fn ($v) => $v !== null), $items),
        ], fn ($v) => $v !== null && $v !== []);

        $metaName = match ($eventName) {
            'view_item' => 'ViewContent',
            'view_item_list', 'select_item' => 'ViewContent',
            'add_to_cart' => 'AddToCart',
            'begin_checkout' => 'InitiateCheckout',
            default => 'ViewContent',
        };

        return [
            'event_name' => $eventName,
            'event_id' => $eventId,
            'ga4' => [
                'name' => $eventName,
                'params' => $ga4Params,
            ],
            'meta' => [
                'event_name' => $metaName,
                'event_id' => $eventId,
                'custom_data' => array_filter([
                    'currency' => $currency,
                    'value' => $value,
                    'content_type' => 'product',
                    'contents' => array_map(fn (array $i) => array_filter([
                        'id' => $i['item_id'],
                        'quantity' => $i['quantity'],
                        'item_price' => $i['price'],
                    ], fn ($v) => $v !== null), $items),
                ], fn ($v) => $v !== null && $v !== []),
            ],
        ];
    }
}
