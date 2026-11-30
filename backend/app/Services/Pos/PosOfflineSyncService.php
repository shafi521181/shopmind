<?php

namespace App\Services\Pos;

use App\Exceptions\DomainException;
use App\Models\PosOfflineSyncLog;
use App\Models\PosRegister;
use App\Models\PosShift;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use Illuminate\Support\Facades\DB;

/**
 * Offline POS design with explicit consistency restrictions:
 * - Offline queue is allowed only as a deferred sync buffer.
 * - On sync, inventory AND payment controls are revalidated.
 * - Failures are rejected with reasons — never silently applied.
 */
class PosOfflineSyncService
{
    public function __construct(
        private readonly PosCartService $carts,
        private readonly PosSaleService $sales,
        private readonly AuditLogger $audit,
    ) {}

    /**
     * @param  array{
     *     client_event_id: string,
     *     pos_register_id: int,
     *     event_type: string,
     *     payload: array<string, mixed>
     * }  $event
     */
    public function ingest(array $event, User $cashier): PosOfflineSyncLog
    {
        if (! config('shopmind.pos.allow_offline_queue', true)) {
            throw new DomainException('Offline POS queue is disabled.', 422, 'offline_disabled');
        }

        $existing = PosOfflineSyncLog::query()
            ->where('client_event_id', $event['client_event_id'])
            ->first();
        if ($existing) {
            return $existing;
        }

        $log = PosOfflineSyncLog::query()->create([
            'client_event_id' => $event['client_event_id'],
            'pos_register_id' => $event['pos_register_id'],
            'event_type' => $event['event_type'],
            'status' => 'received',
            'payload' => $event['payload'],
            'received_at' => now(),
        ]);

        return $this->process($log, $cashier);
    }

    public function process(PosOfflineSyncLog $log, User $cashier): PosOfflineSyncLog
    {
        if (in_array($log->status, ['applied', 'rejected'], true)) {
            return $log;
        }

        return DB::transaction(function () use ($log, $cashier) {
            /** @var PosOfflineSyncLog $locked */
            $locked = PosOfflineSyncLog::query()->whereKey($log->id)->lockForUpdate()->firstOrFail();
            if (in_array($locked->status, ['applied', 'rejected'], true)) {
                return $locked;
            }

            try {
                if ($locked->event_type !== 'sale') {
                    throw new DomainException('Unsupported offline event type.', 422, 'offline_event_unsupported');
                }

                $payload = $locked->payload;
                $register = PosRegister::query()->findOrFail($locked->pos_register_id);
                $shift = PosShift::query()
                    ->where('pos_register_id', $register->id)
                    ->where('status', 'open')
                    ->latest('id')
                    ->first();

                if (! $shift) {
                    throw new DomainException('No open shift for offline sync.', 422, 'shift_closed');
                }

                // Explicit restriction: revalidate inventory
                if (config('shopmind.pos.offline_must_revalidate_inventory', true)) {
                    $cart = $this->carts->openCart($shift, $cashier, true, $locked->client_event_id);
                    foreach ($payload['lines'] ?? [] as $line) {
                        $sku = $line['sku'] ?? $line['barcode'] ?? null;
                        if (! $sku) {
                            throw new DomainException('Offline line missing SKU.', 422, 'offline_line_invalid');
                        }
                        $this->carts->addLine($cart, (string) $sku, (int) ($line['quantity'] ?? 0), $shift);
                    }
                } else {
                    throw new DomainException('Inventory bypass is forbidden.', 500, 'offline_inventory_bypass_forbidden');
                }

                // Explicit restriction: revalidate payment
                if (! config('shopmind.pos.offline_must_revalidate_payment', true)) {
                    throw new DomainException('Payment bypass is forbidden.', 500, 'offline_payment_bypass_forbidden');
                }

                $method = $payload['payment_method'] ?? null;
                if (! $method) {
                    throw new DomainException('Offline sale missing payment method.', 422, 'offline_payment_missing');
                }

                $sale = $this->sales->checkout($cart->fresh(['lines']), $shift, [
                    'payment_method' => $method,
                    'amount_tendered_minor' => $payload['amount_tendered_minor'] ?? null,
                    'idempotency_key' => 'offline-'.$locked->client_event_id,
                    'is_offline_origin' => true,
                ], $cashier);

                $locked->status = 'applied';
                $locked->processed_at = now();
                $locked->rejection_reason = null;
                $locked->save();

                $this->audit->record('pos.offline.applied', $locked, null, [
                    'pos_sale_id' => $sale->id,
                ], $cashier);

                return $locked->fresh();
            } catch (DomainException $e) {
                $locked->status = 'rejected';
                $locked->rejection_reason = ($e->errorCode() ?? 'domain_error').': '.$e->getMessage();
                $locked->processed_at = now();
                $locked->save();

                $this->audit->record('pos.offline.rejected', $locked, null, [
                    'reason' => $locked->rejection_reason,
                ], $cashier);

                return $locked->fresh();
            } catch (\Throwable $e) {
                $locked->status = 'rejected';
                $locked->rejection_reason = 'sync_error: '.$e->getMessage();
                $locked->processed_at = now();
                $locked->save();

                return $locked->fresh();
            }
        });
    }
}
