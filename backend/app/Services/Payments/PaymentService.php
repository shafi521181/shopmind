<?php

namespace App\Services\Payments;

use App\Enums\OrderStatus;
use App\Enums\PaymentAttemptStatus;
use App\Enums\PaymentStatus;
use App\Exceptions\DomainException;
use App\Models\Order;
use App\Models\PaymentAttempt;
use App\Models\PaymentTransaction;
use App\Models\User;
use App\Services\Commerce\OrderTimelineService;
use App\Services\Loyalty\OrderLoyaltyService;
use App\Services\Notifications\CustomerNotifier;
use App\Services\Payments\Support\PayloadSanitizer;
use App\Services\Tracking\PurchaseTrackingService;
use App\Support\Money;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class PaymentService
{
    public function __construct(
        private readonly PaymentProviderManager $providers,
        private readonly OrderTimelineService $timeline,
        private readonly CustomerNotifier $notifier,
        private readonly OrderLoyaltyService $orderLoyalty,
        private readonly PurchaseTrackingService $purchaseTracking,
    ) {}

    /**
     * Start online payment for an order. COD must use CodService instead.
     *
     * @param  array<string, mixed>  $options
     */
    public function initiateOnline(Order $order, ?string $providerCode = null, ?User $actor = null, array $options = []): PaymentAttempt
    {
        if ($order->payment_method_code === 'cod') {
            throw new DomainException('COD orders do not use online payment initiation.', 422, 'cod_not_online');
        }

        if (in_array($order->payment_status, [PaymentStatus::Paid, PaymentStatus::Refunded], true)) {
            throw new DomainException('Order payment is already finalized.', 422, 'payment_already_final');
        }

        $idempotencyKey = (string) ($options['idempotency_key'] ?? '');
        if ($idempotencyKey !== '') {
            $existing = PaymentAttempt::query()->where('idempotency_key', $idempotencyKey)->first();
            if ($existing && (int) $existing->order_id === (int) $order->id) {
                return $existing->fresh(['transactions']);
            }
        }

        $requested = $providerCode ?: (string) $order->payment_method_code;
        if (! in_array($requested, ['sandbox', 'sslcommerz', 'bkash'], true)) {
            $requested = (string) config('shopmind.payments.default_provider', 'sandbox');
        }

        if (! $this->providers->isConfigured($requested)) {
            throw new DomainException(
                "Live payment provider [{$requested}] is not configured. Use provider=sandbox or supply credentials.",
                503,
                'payment_provider_unavailable',
            );
        }

        $provider = $this->providers->driver($requested);

        return DB::transaction(function () use ($order, $provider, $actor, $options, $idempotencyKey) {
            /** @var Order $lockedOrder */
            $lockedOrder = Order::query()->whereKey($order->id)->lockForUpdate()->firstOrFail();

            if (in_array($lockedOrder->payment_status, [PaymentStatus::Paid, PaymentStatus::Refunded], true)) {
                throw new DomainException('Order payment is already finalized.', 422, 'payment_already_final');
            }

            // Reuse a recent open gateway session to avoid duplicate charges / parallel checkouts.
            $reuseMinutes = max(1, (int) config('shopmind.payments.reconcile.open_attempt_reuse_minutes', 15));
            $open = PaymentAttempt::query()
                ->where('order_id', $lockedOrder->id)
                ->where('provider', $provider->code())
                ->whereIn('status', [
                    PaymentAttemptStatus::Initiated->value,
                    PaymentAttemptStatus::RequiresAction->value,
                    PaymentAttemptStatus::Pending->value,
                    PaymentAttemptStatus::Unknown->value,
                ])
                ->whereNotNull('redirect_url')
                ->where('attempted_at', '>=', now()->subMinutes($reuseMinutes))
                ->orderByDesc('id')
                ->lockForUpdate()
                ->first();

            if ($open) {
                return $open->fresh(['transactions']);
            }

            // After a failed/cancelled attempt, reset order to pending so retries are explicit.
            if ($lockedOrder->payment_status === PaymentStatus::Failed) {
                $from = $lockedOrder->payment_status->value;
                $lockedOrder->payment_status = PaymentStatus::Pending;
                $lockedOrder->save();
                $this->timeline->record(
                    $lockedOrder,
                    'payment_status',
                    $from,
                    PaymentStatus::Pending->value,
                    $actor,
                    'Payment retry started — prior attempt failed or cancelled',
                );
            }

            $attempt = PaymentAttempt::query()->create([
                'attempt_ref' => 'PAY-'.strtoupper(Str::random(12)),
                'idempotency_key' => $idempotencyKey !== '' ? $idempotencyKey : ('pay-init-'.$lockedOrder->id.'-'.Str::uuid()),
                'order_id' => $lockedOrder->id,
                'provider' => $provider->code(),
                'method_code' => $lockedOrder->payment_method_code,
                'status' => PaymentAttemptStatus::Initiated->value,
                'currency_code' => $lockedOrder->currency_code,
                'amount_minor' => $lockedOrder->total_amount_minor,
                'is_sandbox' => $provider->isSandbox(),
                'provider_payload' => ['note' => 'Initiating — card data never stored'],
                'attempted_at' => now(),
            ]);

            $result = $provider->initiate($lockedOrder, $attempt, $options);

            $attempt->forceFill([
                'provider_session_id' => $result['provider_session_id'],
                'redirect_url' => $result['redirect_url'],
                'status' => $result['status'],
                'provider_payload' => PayloadSanitizer::sanitize($result['payload']),
                'is_sandbox' => $provider->isSandbox(),
            ])->save();

            $this->timeline->record(
                $lockedOrder,
                'payment_status',
                $lockedOrder->payment_status->value,
                $lockedOrder->payment_status->value,
                $actor,
                'Online payment initiated via '.$provider->code().($provider->isSandbox() ? ' (SANDBOX)' : ''),
            );

            return $attempt->fresh();
        });
    }

    /**
     * Sandbox-only completion used by the storefront sandbox pay UI.
     * Never marks paid from a browser redirect alone for live gateways.
     */
    public function completeSandbox(PaymentAttempt $attempt, string $result, ?User $actor = null): PaymentAttempt
    {
        if ($attempt->provider !== 'sandbox' || ! $attempt->is_sandbox) {
            throw new DomainException('Only sandbox attempts can use sandbox completion.', 422, 'sandbox_only');
        }

        if (in_array($attempt->status, [
            PaymentAttemptStatus::Captured->value,
            PaymentAttemptStatus::Failed->value,
            PaymentAttemptStatus::Cancelled->value,
        ], true)) {
            return $attempt->fresh(['transactions']);
        }

        $status = match ($result) {
            'success', 'captured', 'paid' => PaymentAttemptStatus::Captured->value,
            'fail', 'failed' => PaymentAttemptStatus::Failed->value,
            'cancel', 'cancelled' => PaymentAttemptStatus::Cancelled->value,
            'pending' => PaymentAttemptStatus::Pending->value,
            default => PaymentAttemptStatus::Unknown->value,
        };

        return $this->applyProviderOutcome($attempt, [
            'attempt_ref' => $attempt->attempt_ref,
            'provider_event_id' => 'sandbox_complete_'.$attempt->attempt_ref.'_'.$status,
            'status' => $status,
            'provider_txn_id' => 'sandbox_txn_'.Str::lower(Str::random(10)),
            'amount_minor' => (int) $attempt->amount_minor,
            'sanitized_payload' => [
                'mode' => config('shopmind.payments.sandbox.mode_label'),
                'result' => $result,
                'note' => 'Sandbox completion — not a real charge.',
            ],
        ], $actor);
    }

    /**
     * Apply a canonical provider outcome. Idempotent on transaction idempotency_key.
     *
     * @param  array<string, mixed>  $normalized  from provider parseWebhook/queryStatus
     */
    public function applyProviderOutcome(PaymentAttempt $attempt, array $normalized, ?User $actor = null): PaymentAttempt
    {
        return DB::transaction(function () use ($attempt, $normalized, $actor) {
            /** @var PaymentAttempt $locked */
            $locked = PaymentAttempt::query()->whereKey($attempt->id)->lockForUpdate()->firstOrFail();
            $order = Order::query()->whereKey($locked->order_id)->lockForUpdate()->firstOrFail();

            $status = PaymentAttemptStatus::from($normalized['status']);
            $txnKey = 'txn-'.$locked->attempt_ref.'-'.$status->value.'-'.($normalized['provider_txn_id'] ?? 'none');

            $existingTxn = PaymentTransaction::query()->where('idempotency_key', $txnKey)->first();
            if ($existingTxn) {
                return $locked->fresh(['transactions']);
            }

            if ($locked->status === PaymentAttemptStatus::Captured->value && $status === PaymentAttemptStatus::Captured) {
                return $locked->fresh(['transactions']);
            }

            // Reject capture when amount/currency disagree with the attempt (webhook tampering).
            if ($status === PaymentAttemptStatus::Captured) {
                if (isset($normalized['amount_minor']) && (int) $normalized['amount_minor'] !== (int) $locked->amount_minor) {
                    $status = PaymentAttemptStatus::Failed;
                    $normalized['sanitized_payload'] = PayloadSanitizer::sanitize(array_merge(
                        $normalized['sanitized_payload'] ?? [],
                        [
                            'reconciliation_error' => 'amount_mismatch',
                            'expected_amount_minor' => $locked->amount_minor,
                            'reported_amount_minor' => (int) $normalized['amount_minor'],
                        ],
                    ));
                }
                if (isset($normalized['currency_code'])
                    && strtoupper((string) $normalized['currency_code']) !== strtoupper((string) $locked->currency_code)) {
                    $status = PaymentAttemptStatus::Failed;
                    $normalized['sanitized_payload'] = PayloadSanitizer::sanitize(array_merge(
                        $normalized['sanitized_payload'] ?? [],
                        [
                            'reconciliation_error' => 'currency_mismatch',
                            'expected_currency' => $locked->currency_code,
                            'reported_currency' => $normalized['currency_code'],
                        ],
                    ));
                }
            }

            if ($status === PaymentAttemptStatus::Unknown) {
                $provider = $this->providers->driver($locked->provider);
                $queried = $provider->queryStatus($locked);
                $status = PaymentAttemptStatus::from($queried['status']);
                $normalized = array_merge($normalized, $queried);
                $normalized['sanitized_payload'] = PayloadSanitizer::sanitize(
                    array_merge($normalized['sanitized_payload'] ?? [], $queried['sanitized_payload'] ?? [])
                );
            }

            $locked->status = $status->value;
            $locked->provider_payload = PayloadSanitizer::sanitize(array_merge(
                $locked->provider_payload ?? [],
                $normalized['sanitized_payload'] ?? [],
            ));
            if ($status->isTerminal() || $status === PaymentAttemptStatus::Authorized) {
                $locked->finalized_at = now();
            }
            $locked->save();

            $txnType = match ($status) {
                PaymentAttemptStatus::Authorized => 'authorize',
                PaymentAttemptStatus::Captured => 'capture',
                PaymentAttemptStatus::Failed, PaymentAttemptStatus::Cancelled => 'void',
                default => 'capture',
            };

            if (in_array($status, [PaymentAttemptStatus::Authorized, PaymentAttemptStatus::Captured, PaymentAttemptStatus::Failed], true)) {
                PaymentTransaction::query()->create([
                    'transaction_ref' => 'TXN-'.strtoupper(Str::random(12)),
                    'idempotency_key' => $txnKey,
                    'payment_attempt_id' => $locked->id,
                    'order_id' => $order->id,
                    'type' => $txnType,
                    'status' => $status === PaymentAttemptStatus::Failed ? 'failed' : 'posted',
                    'currency_code' => $locked->currency_code,
                    'amount_minor' => $normalized['amount_minor'] ?? $locked->amount_minor,
                    'provider_txn_id' => $normalized['provider_txn_id'] ?? null,
                    'raw_provider_payload' => PayloadSanitizer::sanitize($normalized['sanitized_payload'] ?? []),
                    'is_sandbox' => $locked->is_sandbox,
                    'posted_at' => now(),
                ]);
            }

            $fromPay = $order->payment_status->value;
            if ($status === PaymentAttemptStatus::Captured) {
                $order->payment_status = PaymentStatus::Paid;
                if ($order->status === OrderStatus::Placed) {
                    $fromOrder = $order->status->value;
                    $order->status = OrderStatus::Paid;
                    $this->timeline->record($order, 'status', $fromOrder, OrderStatus::Paid->value, $actor, 'Payment captured');
                }
            } elseif ($status === PaymentAttemptStatus::Authorized) {
                $order->payment_status = PaymentStatus::Authorized;
            } elseif ($status === PaymentAttemptStatus::Failed || $status === PaymentAttemptStatus::Cancelled) {
                $order->payment_status = PaymentStatus::Failed;
            }

            $order->save();
            if ($fromPay !== $order->payment_status->value) {
                $this->timeline->record($order, 'payment_status', $fromPay, $order->payment_status->value, $actor);
            }

            if ($status === PaymentAttemptStatus::Captured) {
                $this->notifier->notify(
                    'payment.captured',
                    $order->user,
                    $order->guest_email ?? $order->user?->email,
                    Order::class,
                    $order->id,
                    [
                        'order_number' => $order->order_number,
                        'amount_minor' => $locked->amount_minor,
                        'is_sandbox' => $locked->is_sandbox,
                    ],
                );
                $paidOrder = $order->fresh(['items', 'user']);
                $this->orderLoyalty->onPaymentVerified($paidOrder);
                $this->purchaseTracking->emitIfEligible($paidOrder, 'payment_captured');
            }

            return $locked->fresh(['transactions']);
        });
    }

    /**
     * Authoritative provider query for ambiguous / delayed outcomes.
     * Does not trust browser redirects; does not release inventory.
     */
    public function reconcileUnknown(PaymentAttempt $attempt, ?User $actor = null): PaymentAttempt
    {
        if (in_array($attempt->status, [
            PaymentAttemptStatus::Captured->value,
            PaymentAttemptStatus::Failed->value,
            PaymentAttemptStatus::Cancelled->value,
        ], true)) {
            return $attempt->fresh(['transactions']);
        }

        if (! $this->providers->isConfigured((string) $attempt->provider)) {
            throw new DomainException(
                "Cannot reconcile — provider [{$attempt->provider}] is not configured.",
                503,
                'payment_provider_unavailable',
            );
        }

        $provider = $this->providers->driver($attempt->provider);
        $queried = $provider->queryStatus($attempt);

        $meta = is_array($queried['sanitized_payload'] ?? null) ? $queried['sanitized_payload'] : [];
        $meta['last_reconcile_at'] = now()->toIso8601String();
        $meta['reconcile_source'] = 'provider_query';

        $status = PaymentAttemptStatus::from($queried['status']);

        // Still uncertain — stamp reconcile time but leave unpaid and keep reservations.
        if (in_array($status, [
            PaymentAttemptStatus::Unknown,
            PaymentAttemptStatus::Pending,
            PaymentAttemptStatus::RequiresAction,
            PaymentAttemptStatus::Initiated,
        ], true)) {
            $payload = is_array($attempt->provider_payload) ? $attempt->provider_payload : [];
            $attempt->provider_payload = PayloadSanitizer::sanitize(array_merge($payload, $meta));
            if ($status === PaymentAttemptStatus::Pending || $status === PaymentAttemptStatus::Unknown) {
                $attempt->status = $status->value;
            }
            $attempt->save();

            return $attempt->fresh(['transactions']);
        }

        $amountMinor = isset($queried['amount_minor'])
            ? (int) $queried['amount_minor']
            : (isset($meta['amount']) && is_numeric($meta['amount'])
                ? Money::toMinor($meta['amount'])
                : (int) $attempt->amount_minor);
        $currency = isset($queried['currency_code'])
            ? (string) $queried['currency_code']
            : (isset($meta['currency']) && is_string($meta['currency']) && $meta['currency'] !== ''
                ? (string) $meta['currency']
                : (string) $attempt->currency_code);

        return $this->applyProviderOutcome($attempt, [
            'status' => $status->value,
            'provider_txn_id' => $queried['provider_txn_id'] ?? null,
            'amount_minor' => $amountMinor,
            'currency_code' => $currency,
            'sanitized_payload' => $meta,
        ], $actor);
    }
}
