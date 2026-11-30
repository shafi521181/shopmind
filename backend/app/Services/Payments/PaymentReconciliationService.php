<?php

namespace App\Services\Payments;

use App\Enums\PaymentAttemptStatus;
use App\Exceptions\DomainException;
use App\Models\PaymentAttempt;
use Illuminate\Support\Collection;

/**
 * Bounded reconciliation for unresolved online payment attempts.
 * Uses each provider's documented queryStatus API — never invents outcomes.
 * Does not release inventory reservations (uncertain payments stay reserved until cancel/TTL).
 */
class PaymentReconciliationService
{
    public function __construct(
        private readonly PaymentService $payments,
        private readonly PaymentProviderManager $providers,
    ) {}

    /**
     * @return array{synced: int, skipped: int, failed: int, errors: list<array{attempt_id: int, code: string|null, message: string}>}
     */
    public function reconcileDue(?int $limit = null, ?int $minIntervalMinutes = null): array
    {
        $limit = max(1, $limit ?? (int) config('shopmind.payments.reconcile.batch_limit', 50));
        $minInterval = max(0, $minIntervalMinutes ?? (int) config('shopmind.payments.reconcile.min_interval_minutes', 5));
        $minAge = max(0, (int) config('shopmind.payments.reconcile.min_age_minutes', 2));
        $staleDays = max(1, (int) config('shopmind.payments.reconcile.stale_after_days', 7));

        $synced = 0;
        $skipped = 0;
        $failed = 0;
        $errors = [];

        foreach ($this->candidates($limit, $minAge, $staleDays) as $attempt) {
            if ($this->recentlyReconciled($attempt, $minInterval)) {
                $skipped++;
                continue;
            }

            if (! $this->providers->isConfigured((string) $attempt->provider)) {
                $skipped++;
                continue;
            }

            try {
                $this->payments->reconcileUnknown($attempt);
                $synced++;
            } catch (DomainException $e) {
                $failed++;
                $errors[] = [
                    'attempt_id' => (int) $attempt->id,
                    'code' => $e->errorCode(),
                    'message' => $e->getMessage(),
                ];
                $this->recordFailure($attempt, $e);
            } catch (\Throwable $e) {
                $failed++;
                $errors[] = [
                    'attempt_id' => (int) $attempt->id,
                    'code' => 'payment_reconcile_failed',
                    'message' => $e->getMessage(),
                ];
                $this->recordFailure($attempt, $e);
            }
        }

        return compact('synced', 'skipped', 'failed', 'errors');
    }

    /**
     * @return Collection<int, PaymentAttempt>
     */
    private function candidates(int $limit, int $minAgeMinutes, int $staleDays): Collection
    {
        $open = [
            PaymentAttemptStatus::Initiated->value,
            PaymentAttemptStatus::RequiresAction->value,
            PaymentAttemptStatus::Pending->value,
            PaymentAttemptStatus::Unknown->value,
        ];

        return PaymentAttempt::query()
            ->whereIn('provider', ['sandbox', 'sslcommerz', 'bkash'])
            ->whereIn('status', $open)
            ->where('attempted_at', '<=', now()->subMinutes($minAgeMinutes))
            ->where('attempted_at', '>=', now()->subDays($staleDays))
            ->whereHas('order', function ($query): void {
                $query->whereNotIn('payment_status', ['paid', 'refunded', 'partially_refunded']);
            })
            ->orderBy('id')
            ->limit($limit)
            ->get();
    }

    private function recentlyReconciled(PaymentAttempt $attempt, int $minIntervalMinutes): bool
    {
        if ($minIntervalMinutes < 1) {
            return false;
        }

        $last = $attempt->provider_payload['last_reconcile_at'] ?? null;
        if (! is_string($last) || $last === '') {
            return false;
        }

        try {
            return \Carbon\Carbon::parse($last)->greaterThan(now()->subMinutes($minIntervalMinutes));
        } catch (\Throwable) {
            return false;
        }
    }

    private function recordFailure(PaymentAttempt $attempt, \Throwable $e): void
    {
        $meta = is_array($attempt->provider_payload) ? $attempt->provider_payload : [];
        $meta['last_reconcile_at'] = now()->toIso8601String();
        $meta['last_reconcile_error'] = [
            'code' => $e instanceof DomainException ? $e->errorCode() : 'payment_reconcile_failed',
            'message' => $e->getMessage(),
        ];
        $meta['reconcile_failure_count'] = (int) ($meta['reconcile_failure_count'] ?? 0) + 1;
        $attempt->provider_payload = $meta;
        $attempt->save();
    }
}
