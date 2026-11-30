<?php

namespace App\Services\Tracking;

use App\Models\Order;
use App\Models\TrackingDeliveryLog;
use App\Services\Tracking\Transports\TrackingTransport;
use App\Services\Tracking\Transports\TrackingTransportFactory;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class TrackingDispatcher
{
    public function __construct(
        private readonly TrackingPayloadBuilder $builder,
        private readonly TrackingTransportFactory $factory,
        private readonly ?TrackingTransport $transport = null,
    ) {}

    private function transport(): TrackingTransport
    {
        return $this->transport ?? $this->factory->make();
    }

    /**
     * Idempotent channel delivery. Retries bump attempt_count but never duplicate a sent row.
     *
     * @param  array<string, mixed>  $payload
     */
    public function dispatch(
        string $channel,
        string $eventName,
        string $eventId,
        array $payload,
        ?Order $order = null,
        ?string $skipReason = null,
    ): TrackingDeliveryLog {
        $idempotency = $channel.'|'.$eventName.'|'.$eventId;

        return DB::transaction(function () use ($channel, $eventName, $eventId, $payload, $order, $skipReason, $idempotency) {
            $existing = TrackingDeliveryLog::query()
                ->where('idempotency_key', $idempotency)
                ->lockForUpdate()
                ->first();

            if ($existing && in_array($existing->status, ['sent', 'skipped'], true)) {
                return $existing;
            }

            $log = $existing ?? TrackingDeliveryLog::query()->create([
                'channel' => $channel,
                'event_name' => $eventName,
                'event_id' => $eventId,
                'idempotency_key' => $idempotency,
                'order_id' => $order?->id,
                'order_number' => $order?->order_number,
                'status' => 'queued',
                'payload_sanitized' => $this->sanitize($payload),
                'attempt_count' => 0,
            ]);

            if ($skipReason) {
                $log->status = 'skipped';
                $log->skip_reason = $skipReason;
                $log->attempt_count = (int) $log->attempt_count + 1;
                $log->save();

                return $log;
            }

            $result = match ($channel) {
                'ga4' => $this->transport()->sendGa4($payload),
                'meta_capi' => $this->transport()->sendMetaCapi($payload),
                default => ['ok' => false, 'mode' => 'unknown', 'response' => ['error' => 'unknown_channel']],
            };

            $httpAttempts = (int) ($result['response']['attempts'] ?? 1);
            $log->attempt_count = (int) $log->attempt_count + max(1, $httpAttempts);
            $log->response_sanitized = $this->sanitize($result['response'] ?? []);
            $log->status = ($result['ok'] ?? false) ? 'sent' : 'failed';
            $log->sent_at = ($result['ok'] ?? false) ? now() : null;
            $log->save();

            return $log;
        });
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    private function sanitize(array $payload): array
    {
        $json = json_encode($payload);
        $decoded = is_string($json) ? json_decode($json, true) : [];
        if (! is_array($decoded)) {
            return [];
        }

        array_walk_recursive($decoded, function (&$value, $key): void {
            $k = Str::lower((string) $key);
            if (str_contains($k, 'token') || str_contains($k, 'secret') || str_contains($k, 'password')
                || str_contains($k, 'email') || str_contains($k, 'phone') || $k === 'authorization'
                || str_contains($k, 'access_token') || str_contains($k, 'api_secret')) {
                $value = '[redacted]';
            }
        });

        return $decoded;
    }
}
