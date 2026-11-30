<?php

namespace App\Services\Returns;

use App\Enums\PaymentStatus;
use App\Exceptions\DomainException;
use App\Models\Order;
use App\Models\PaymentAttempt;
use App\Models\PaymentTransaction;
use App\Models\ProductReturn;
use App\Models\Refund;
use App\Models\User;
use App\Services\Commerce\OrderTimelineService;
use App\Services\Loyalty\OrderLoyaltyService;
use App\Services\Notifications\CustomerNotifier;
use App\Services\Payments\PaymentProviderManager;
use App\Services\Payments\Support\PayloadSanitizer;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class RefundService
{
    public function __construct(
        private readonly PaymentProviderManager $providers,
        private readonly OrderTimelineService $timeline,
        private readonly CustomerNotifier $notifier,
        private readonly OrderLoyaltyService $orderLoyalty,
    ) {}

    /**
     * Execute an approved refund against the original payment attempt / COD ledger.
     */
    public function execute(
        Order $order,
        int $amountMinor,
        ?ProductReturn $return = null,
        ?User $actor = null,
        ?string $idempotencyKey = null,
    ): Refund {
        if ($amountMinor < 1) {
            throw new DomainException('Refund amount must be positive.', 422, 'invalid_amount');
        }

        if ($return && ! $return->refund_approved) {
            throw new DomainException('Return refund is not approved.', 422, 'refund_not_approved');
        }

        if ($idempotencyKey) {
            $existing = Refund::query()->where('idempotency_key', $idempotencyKey)->first();
            if ($existing) {
                return $existing;
            }
        }

        return DB::transaction(function () use ($order, $amountMinor, $return, $actor, $idempotencyKey) {
            $lockedOrder = Order::query()->whereKey($order->id)->lockForUpdate()->firstOrFail();

            // Sum posted refunds only after order row lock to prevent concurrent over-refund.
            $alreadyRefunded = (int) Refund::query()
                ->where('order_id', $lockedOrder->id)
                ->where('status', 'posted')
                ->sum('amount_minor');

            if ($alreadyRefunded + $amountMinor > (int) $lockedOrder->total_amount_minor) {
                throw new DomainException('Refund exceeds order total.', 422, 'refund_exceeds_total');
            }

            $refund = Refund::query()->create([
                'refund_ref' => 'RFN-'.strtoupper(Str::random(10)),
                'idempotency_key' => $idempotencyKey ?? ('refund-'.$lockedOrder->id.'-'.Str::uuid()),
                'order_id' => $lockedOrder->id,
                'return_id' => $return?->id,
                'status' => 'pending',
                'currency_code' => $lockedOrder->currency_code,
                'amount_minor' => $amountMinor,
                'approved_by' => $actor?->id,
                'approved_at' => now(),
                'is_sandbox' => true,
            ]);

            if ($lockedOrder->payment_method_code === 'cod') {
                $refund->forceFill([
                    'provider' => 'cod',
                    'provider_refund_id' => 'cod_rf_'.$refund->id,
                    'status' => 'posted',
                    'is_sandbox' => false,
                    'provider_payload' => ['note' => 'COD refund recorded as ledger credit / cash return'],
                    'posted_at' => now(),
                ])->save();
            } else {
                $attempt = PaymentAttempt::query()
                    ->where('order_id', $lockedOrder->id)
                    ->where('status', 'succeeded')
                    ->latest('id')
                    ->first();

                if (! $attempt) {
                    throw new DomainException('No captured payment attempt available for refund.', 422, 'no_capturable_payment');
                }

                $provider = $this->providers->driver($attempt->provider);
                $result = $provider->refund($attempt, $refund);

                $txn = PaymentTransaction::query()->create([
                    'transaction_ref' => 'TXN-'.strtoupper(Str::random(12)),
                    'idempotency_key' => 'refund-txn-'.$refund->idempotency_key,
                    'payment_attempt_id' => $attempt->id,
                    'order_id' => $lockedOrder->id,
                    'type' => 'refund',
                    'status' => $result['status'] === 'posted' ? 'posted' : 'failed',
                    'currency_code' => $lockedOrder->currency_code,
                    'amount_minor' => -1 * $amountMinor,
                    'provider_txn_id' => $result['provider_refund_id'],
                    'raw_provider_payload' => PayloadSanitizer::sanitize($result['sanitized_payload']),
                    'is_sandbox' => $provider->isSandbox(),
                    'posted_at' => now(),
                ]);

                $refund->forceFill([
                    'provider' => $provider->code(),
                    'provider_refund_id' => $result['provider_refund_id'],
                    'payment_transaction_id' => $txn->id,
                    'is_sandbox' => $provider->isSandbox(),
                    'status' => $result['status'] === 'posted' ? 'posted' : 'failed',
                    'is_sandbox' => $provider->isSandbox(),
                    'provider_payload' => PayloadSanitizer::sanitize($result['sanitized_payload']),
                    'posted_at' => $result['status'] === 'posted' ? now() : null,
                ])->save();
            }

            if ($refund->status === 'posted') {
                $from = $lockedOrder->payment_status->value;
                $newTotalRefunded = $alreadyRefunded + $amountMinor;
                $lockedOrder->payment_status = $newTotalRefunded >= (int) $lockedOrder->total_amount_minor
                    ? PaymentStatus::Refunded
                    : PaymentStatus::PartiallyRefunded;
                $lockedOrder->save();

                $this->timeline->record($lockedOrder, 'payment_status', $from, $lockedOrder->payment_status->value, $actor, 'Refund '.$refund->refund_ref);

                if ($return) {
                    $return->status = 'refunded';
                    $return->save();
                }

                $this->notifier->notify(
                    'refund.posted',
                    $lockedOrder->user,
                    $lockedOrder->guest_email ?? $lockedOrder->user?->email,
                    Refund::class,
                    $refund->id,
                    [
                        'refund_ref' => $refund->refund_ref,
                        'amount_minor' => $amountMinor,
                        'is_sandbox' => $refund->is_sandbox,
                    ],
                );

                $this->orderLoyalty->onRefundPosted($lockedOrder->fresh(), $refund->fresh());
            }

            return $refund->fresh();
        });
    }
}
