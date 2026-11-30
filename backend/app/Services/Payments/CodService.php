<?php

namespace App\Services\Payments;

use App\Enums\PaymentStatus;
use App\Exceptions\DomainException;
use App\Models\CodCollection;
use App\Models\CodRemittance;
use App\Models\CodRemittanceItem;
use App\Models\Order;
use App\Models\User;
use App\Services\Commerce\OrderTimelineService;
use App\Services\Loyalty\OrderLoyaltyService;
use App\Services\Notifications\CustomerNotifier;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class CodService
{
    public function __construct(
        private readonly OrderTimelineService $timeline,
        private readonly CustomerNotifier $notifier,
        private readonly OrderLoyaltyService $orderLoyalty,
    ) {}

    /**
     * @param  array{division?: string, district?: string}  $address
     */
    public function assertEligible(?Order $order, array $address, int $amountMinor): void
    {
        if (! app(PaymentSettingsService::class)->isMethodEnabled('cod')) {
            throw new DomainException('COD is disabled.', 422, 'cod_disabled');
        }

        $max = (int) config('shopmind.commerce.cod.max_amount_minor', 5000000);
        if ($amountMinor > $max) {
            throw new DomainException('Order exceeds COD maximum amount.', 422, 'cod_amount_exceeded');
        }

        $division = $address['division'] ?? '';
        $eligible = config('shopmind.commerce.cod.eligible_divisions', []);
        if ($eligible !== [] && ! in_array($division, $eligible, true)) {
            throw new DomainException('COD is not available for this division.', 422, 'cod_ineligible_area');
        }

        $blocked = config('shopmind.commerce.cod.blocked_districts', []);
        $district = $address['district'] ?? '';
        if ($district !== '' && in_array($district, $blocked, true)) {
            throw new DomainException('COD is not available for this district.', 422, 'cod_ineligible_area');
        }
    }

    public function ensureCollection(Order $order): CodCollection
    {
        if ($order->payment_method_code !== 'cod') {
            throw new DomainException('Order is not a COD order.', 422, 'not_cod');
        }

        $existing = CodCollection::query()->where('order_id', $order->id)->first();
        if ($existing) {
            return $existing;
        }

        $this->assertEligible($order, $order->shipping_address_snapshot ?? [], (int) $order->total_amount_minor);

        return CodCollection::query()->create([
            'collection_ref' => 'COD-'.strtoupper(Str::random(10)),
            'order_id' => $order->id,
            'currency_code' => $order->currency_code,
            'amount_due_minor' => $order->total_amount_minor,
            'amount_collected_minor' => 0,
            'collection_status' => 'due',
            'delivery_status' => 'pending',
        ]);
    }

    /**
     * Record cash collection independently from delivery confirmation.
     */
    public function recordCollection(CodCollection $collection, int $amountMinor, User $actor, ?string $courierCode = null): CodCollection
    {
        if ($amountMinor < 1) {
            throw new DomainException('Collection amount must be positive.', 422, 'invalid_amount');
        }

        return DB::transaction(function () use ($collection, $amountMinor, $actor, $courierCode) {
            $locked = CodCollection::query()->whereKey($collection->id)->lockForUpdate()->firstOrFail();
            if ($locked->collection_status === 'collected' || $locked->amountOutstandingMinor() < 1) {
                throw new DomainException('COD has already been collected.', 422, 'duplicate_collection');
            }
            if ($amountMinor > $locked->amountOutstandingMinor()) {
                throw new DomainException('Collection exceeds the amount still due.', 422, 'invalid_amount');
            }
            $newCollected = $locked->amount_collected_minor + $amountMinor;
            $locked->amount_collected_minor = $newCollected;
            $locked->collection_status = $newCollected >= $locked->amount_due_minor
                ? 'collected'
                : ($newCollected > 0 ? 'partial' : 'due');
            $locked->collected_at = $locked->collection_status === 'collected' ? now() : $locked->collected_at;
            $locked->collected_by = $actor->id;
            $locked->courier_code = $courierCode ?? $locked->courier_code;
            $locked->save();

            // Delivery status remains independent — do not auto-flip delivery here.
            if ($locked->collection_status === 'collected') {
                $order = Order::query()->whereKey($locked->order_id)->lockForUpdate()->firstOrFail();
                $from = $order->payment_status->value;
                $order->payment_status = PaymentStatus::Paid;
                $order->save();
                $this->timeline->record($order, 'payment_status', $from, PaymentStatus::Paid->value, $actor, 'COD collected');
                $this->notifier->notify(
                    'cod.collected',
                    $order->user,
                    $order->guest_email ?? $order->user?->email,
                    Order::class,
                    $order->id,
                    ['collection_ref' => $locked->collection_ref, 'amount_minor' => $locked->amount_collected_minor],
                );
                $this->orderLoyalty->onPaymentVerified($order->fresh());
            }

            return $locked->fresh();
        });
    }

    public function reverseCollection(CodCollection $collection, User $actor, string $reason): CodCollection
    {
        return DB::transaction(function () use ($collection, $actor, $reason) {
            $locked = CodCollection::query()->whereKey($collection->id)->lockForUpdate()->firstOrFail();
            if ((int) $locked->amount_collected_minor < 1) {
                throw new DomainException('There is no COD collection to reverse.', 422, 'nothing_to_reverse');
            }
            if (CodRemittanceItem::query()->where('cod_collection_id', $locked->id)->exists()) {
                throw new DomainException('A remitted collection cannot be reversed here.', 422, 'collection_remitted');
            }

            $fromAmount = (string) $locked->amount_collected_minor;
            $locked->amount_collected_minor = 0;
            $locked->collection_status = 'due';
            $locked->collected_at = null;
            $locked->save();

            $order = Order::query()->whereKey($locked->order_id)->lockForUpdate()->firstOrFail();
            $this->timeline->record($order, 'cod_collection', $fromAmount, '0', $actor, 'COD collection reversed: '.$reason);
            if ($order->payment_method_code === 'cod' && $order->payment_status === PaymentStatus::Paid) {
                $from = $order->payment_status->value;
                $order->payment_status = PaymentStatus::Pending;
                $order->save();
                $this->timeline->record($order, 'payment_status', $from, PaymentStatus::Pending->value, $actor, 'COD collection reversed: '.$reason);
            }

            return $locked->fresh();
        });
    }

    public function markDelivered(CodCollection $collection, User $actor): CodCollection
    {
        $collection->delivery_status = 'delivered';
        $collection->save();

        $this->timeline->record(
            $collection->order,
            'shipping_status',
            $collection->order->shipping_status->value ?? null,
            $collection->order->shipping_status->value ?? 'delivered',
            $actor,
            'COD delivery marked (collection status='.$collection->collection_status.')',
        );

        return $collection->fresh();
    }

    /**
     * @param  list<int>  $collectionIds
     */
    public function createRemittance(string $courierCode, array $collectionIds, int $feeMinor, User $actor): CodRemittance
    {
        return DB::transaction(function () use ($courierCode, $collectionIds, $feeMinor, $actor) {
            $collections = CodCollection::query()
                ->whereIn('id', $collectionIds)
                ->where('collection_status', 'collected')
                ->lockForUpdate()
                ->get();

            if ($collections->count() !== count(array_unique($collectionIds))) {
                throw new DomainException('All remittance items must be fully collected COD records.', 422, 'invalid_remittance_items');
            }

            $alreadyRemitted = CodRemittanceItem::query()
                ->whereIn('cod_collection_id', $collections->modelKeys())
                ->lockForUpdate()
                ->exists();
            if ($alreadyRemitted) {
                throw new DomainException('A collected COD record can be remitted only once.', 422, 'duplicate_remittance');
            }

            $gross = (int) $collections->sum('amount_collected_minor');
            $remittance = CodRemittance::query()->create([
                'remittance_ref' => 'REM-'.strtoupper(Str::random(10)),
                'courier_code' => $courierCode,
                'currency_code' => 'BDT',
                'gross_amount_minor' => $gross,
                'fee_amount_minor' => $feeMinor,
                'net_amount_minor' => max(0, $gross - $feeMinor),
                'status' => 'pending',
                'remittance_date' => now()->toDateString(),
                'meta' => ['created_by' => $actor->id],
            ]);

            foreach ($collections as $collection) {
                CodRemittanceItem::query()->create([
                    'cod_remittance_id' => $remittance->id,
                    'cod_collection_id' => $collection->id,
                    'amount_minor' => $collection->amount_collected_minor,
                ]);
            }

            return $remittance->load('items');
        });
    }

    public function reconcileRemittance(CodRemittance $remittance, User $actor): CodRemittance
    {
        $remittance->status = 'reconciled';
        $remittance->reconciled_at = now();
        $remittance->reconciled_by = $actor->id;
        $remittance->save();

        return $remittance->fresh('items');
    }
}
