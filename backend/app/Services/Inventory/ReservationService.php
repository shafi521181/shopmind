<?php

namespace App\Services\Inventory;

use App\Enums\MovementType;
use App\Enums\ReservationStatus;
use App\Exceptions\DomainException;
use App\Models\InventoryReservation;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class ReservationService
{
    public function __construct(
        private readonly BalanceService $balances,
        private readonly MovementLedger $ledger,
        private readonly InventoryEventPublisher $events,
        private readonly AuditLogger $audit,
        private readonly LowStockService $lowStock,
    ) {}

    /**
     * @param  array{
     *     warehouse_id: int,
     *     product_variant_id: int,
     *     warehouse_bin_id?: int|null,
     *     quantity: int,
     *     owner_type: string,
     *     owner_id: int,
     *     idempotency_key?: string|null,
     *     expires_at?: string|\DateTimeInterface|null
     * }  $data
     */
    public function reserve(array $data, ?User $actor = null): InventoryReservation
    {
        if (! empty($data['idempotency_key'])) {
            $existing = InventoryReservation::query()
                ->where('owner_type', $data['owner_type'])
                ->where('owner_id', $data['owner_id'])
                ->where('idempotency_key', $data['idempotency_key'])
                ->first();
            if ($existing) {
                return $existing;
            }
        }

        try {
            return DB::transaction(function () use ($data, $actor) {
                // Re-check idempotency inside the txn after balance lock.
                if (! empty($data['idempotency_key'])) {
                    $existing = InventoryReservation::query()
                        ->where('owner_type', $data['owner_type'])
                        ->where('owner_id', $data['owner_id'])
                        ->where('idempotency_key', $data['idempotency_key'])
                        ->first();
                    if ($existing) {
                        return $existing;
                    }
                }

                $balance = $this->balances->lockOrCreate(
                    (int) $data['warehouse_id'],
                    (int) $data['product_variant_id'],
                    $data['warehouse_bin_id'] ?? null,
                );

                $qty = (int) $data['quantity'];
                $this->balances->assertAvailable($balance, $qty);

                $balance->reserved += $qty;
                $balance->save();

                $reservation = InventoryReservation::query()->create([
                    'reservation_ref' => 'RSV-'.strtoupper(Str::random(12)),
                    'idempotency_key' => $data['idempotency_key'] ?? null,
                    'inventory_balance_id' => $balance->id,
                    'product_variant_id' => $balance->product_variant_id,
                    'owner_type' => $data['owner_type'],
                    'owner_id' => $data['owner_id'],
                    'quantity' => $qty,
                    'status' => ReservationStatus::Active,
                    'expires_at' => $data['expires_at'] ?? now()->addMinutes(30),
                ]);

                $this->ledger->append(
                    $balance,
                    MovementType::Reserve,
                    0,
                    'reservation',
                    'reservation',
                    $reservation->id,
                    $actor,
                    $data['idempotency_key'] ? 'mov-reserve-'.$data['idempotency_key'] : null,
                    ['reserved_delta' => $qty, 'available_after' => $balance->available()],
                );

                $this->events->publish('inventory.reservation.created', [
                    'reservation_ref' => $reservation->reservation_ref,
                    'product_variant_id' => $reservation->product_variant_id,
                    'quantity' => $qty,
                    'available_to_sell' => $balance->available(),
                ]);

                $this->lowStock->evaluate($balance);

                return $reservation->fresh(['balance']);
            });
        } catch (\Illuminate\Database\UniqueConstraintViolationException $e) {
            if (empty($data['idempotency_key'])) {
                throw $e;
            }
            $existing = InventoryReservation::query()
                ->where('owner_type', $data['owner_type'])
                ->where('owner_id', $data['owner_id'])
                ->where('idempotency_key', $data['idempotency_key'])
                ->first();
            if ($existing) {
                return $existing;
            }
            throw $e;
        }
    }

    public function release(InventoryReservation $reservation, ?User $actor = null, ?string $idempotencyKey = null): InventoryReservation
    {
        if ($reservation->status !== ReservationStatus::Active) {
            return $reservation;
        }

        return DB::transaction(function () use ($reservation, $actor, $idempotencyKey) {
            /** @var InventoryReservation $locked */
            $locked = InventoryReservation::query()->whereKey($reservation->id)->lockForUpdate()->firstOrFail();
            if ($locked->status !== ReservationStatus::Active) {
                return $locked;
            }

            $balance = \App\Models\InventoryBalance::query()
                ->whereKey($locked->inventory_balance_id)
                ->lockForUpdate()
                ->firstOrFail();

            $balance->reserved = max(0, $balance->reserved - $locked->quantity);
            $balance->save();

            $locked->status = ReservationStatus::Released;
            $locked->released_at = now();
            $locked->save();

            $this->ledger->append(
                $balance,
                MovementType::Release,
                0,
                'reservation_release',
                'reservation',
                $locked->id,
                $actor,
                $idempotencyKey ? 'mov-release-'.$idempotencyKey : null,
                ['reserved_delta' => -$locked->quantity],
            );

            $this->events->publish('inventory.reservation.released', [
                'reservation_ref' => $locked->reservation_ref,
                'quantity' => $locked->quantity,
            ]);

            $this->lowStock->evaluate($balance);

            return $locked->fresh();
        });
    }

    /**
     * Convert an active reservation into a shipment deduction (fulfillment).
     */
    public function convertToFulfillment(InventoryReservation $reservation, ?User $actor = null, ?string $idempotencyKey = null): InventoryReservation
    {
        if ($reservation->status === ReservationStatus::Consumed) {
            return $reservation;
        }

        if ($reservation->status !== ReservationStatus::Active) {
            throw new DomainException('Only active reservations can be fulfilled.', 422, 'invalid_reservation_state');
        }

        return DB::transaction(function () use ($reservation, $actor, $idempotencyKey) {
            /** @var InventoryReservation $locked */
            $locked = InventoryReservation::query()->whereKey($reservation->id)->lockForUpdate()->firstOrFail();
            if ($locked->status === ReservationStatus::Consumed) {
                return $locked;
            }
            if ($locked->status !== ReservationStatus::Active) {
                throw new DomainException('Only active reservations can be fulfilled.', 422, 'invalid_reservation_state');
            }

            $balance = \App\Models\InventoryBalance::query()
                ->whereKey($locked->inventory_balance_id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($balance->reserved < $locked->quantity || $balance->on_hand < $locked->quantity) {
                throw new DomainException('Reservation cannot be fulfilled — stock inconsistency.', 422, 'fulfillment_blocked');
            }

            $balance->reserved -= $locked->quantity;
            $balance->on_hand -= $locked->quantity;
            $balance->save();

            $locked->status = ReservationStatus::Consumed;
            $locked->consumed_at = now();
            $locked->save();

            $this->ledger->append(
                $balance,
                MovementType::Consume,
                -$locked->quantity,
                'fulfillment',
                'reservation',
                $locked->id,
                $actor,
                $idempotencyKey ? 'mov-consume-'.$idempotencyKey : null,
                ['fulfilled_quantity' => $locked->quantity],
            );

            $this->events->publish('inventory.reservation.consumed', [
                'reservation_ref' => $locked->reservation_ref,
                'quantity' => $locked->quantity,
                'available_to_sell' => $balance->available(),
            ]);

            $this->audit->record(
                action: 'inventory.reservation.consumed',
                subject: $locked,
                before: null,
                after: ['status' => 'consumed', 'quantity' => $locked->quantity],
                actor: $actor,
            );

            $this->lowStock->evaluate($balance);

            return $locked->fresh();
        });
    }

    public function expireDue(?User $actor = null): int
    {
        $due = InventoryReservation::query()
            ->where('status', ReservationStatus::Active)
            ->whereNotNull('expires_at')
            ->where('expires_at', '<=', now())
            ->get();

        $count = 0;
        foreach ($due as $reservation) {
            DB::transaction(function () use ($reservation, $actor, &$count) {
                $locked = InventoryReservation::query()->whereKey($reservation->id)->lockForUpdate()->first();
                if (! $locked || $locked->status !== ReservationStatus::Active) {
                    return;
                }

                $balance = \App\Models\InventoryBalance::query()
                    ->whereKey($locked->inventory_balance_id)
                    ->lockForUpdate()
                    ->firstOrFail();

                $balance->reserved = max(0, $balance->reserved - $locked->quantity);
                $balance->save();

                $locked->status = ReservationStatus::Expired;
                $locked->released_at = now();
                $locked->save();

                $this->ledger->append(
                    $balance,
                    MovementType::Release,
                    0,
                    'reservation_expired',
                    'reservation',
                    $locked->id,
                    $actor,
                    'mov-expire-'.$locked->id,
                );

                $count++;
            });
        }

        return $count;
    }
}
