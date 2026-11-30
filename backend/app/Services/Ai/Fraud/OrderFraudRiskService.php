<?php

namespace App\Services\Ai\Fraud;

use App\Jobs\AssessOrderFraudRisk;
use App\Models\Order;
use App\Models\OrderFraudAssessment;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\RateLimiter;

class OrderFraudRiskService
{
    public function __construct(
        private readonly OrderFraudRiskScorer $scorer,
        private readonly AuditLogger $audit,
    ) {}

    public function enabled(): bool
    {
        return (bool) config('shopmind.ai.fraud.enabled', true);
    }

    public function queueAssessment(int $orderId): bool
    {
        if (! $this->enabled()) {
            return false;
        }

        $key = 'fraud-assess:queue:'.$orderId;
        if (RateLimiter::tooManyAttempts($key, (int) config('shopmind.ai.fraud.queue_per_minute', 30))) {
            return false;
        }
        RateLimiter::hit($key, 60);

        $lock = Cache::lock('fraud-assess:lock:'.$orderId, 10);
        if (! $lock->get()) {
            return false;
        }

        try {
            AssessOrderFraudRisk::dispatch($orderId)->afterCommit();
        } finally {
            $lock->release();
        }

        return true;
    }

    public function assess(Order $order): OrderFraudAssessment
    {
        $result = $this->scorer->score($order);
        $existing = OrderFraudAssessment::query()->where('order_id', $order->id)->first();

        if ($existing && $existing->source_content_hash === $result['source_content_hash']) {
            return $existing;
        }

        $autoOpen = in_array($result['band'], ['medium', 'high'], true);
        $reviewStatus = $existing?->review_status;
        if ($reviewStatus === null || $reviewStatus === 'none') {
            $reviewStatus = $autoOpen ? 'open' : 'none';
        }

        $row = OrderFraudAssessment::query()->updateOrCreate(
            ['order_id' => $order->id],
            [
                'score' => $result['score'],
                'band' => $result['band'],
                'reasons' => $result['reasons'],
                'signal_snapshot' => $result['signal_snapshot'],
                'ruleset_version' => $result['ruleset_version'],
                'source_content_hash' => $result['source_content_hash'],
                'advisory_only' => true,
                'review_status' => $reviewStatus,
                'assessed_at' => now(),
            ],
        );

        $this->audit->record(
            action: 'order.fraud.assessed',
            subject: $order,
            before: $existing ? [
                'score' => $existing->score,
                'band' => $existing->band,
                'ruleset_version' => $existing->ruleset_version,
            ] : null,
            after: [
                'score' => $row->score,
                'band' => $row->band,
                'ruleset_version' => $row->ruleset_version,
                'review_status' => $row->review_status,
                'advisory_only' => true,
                'auto_action' => 'none',
            ],
            actor: null,
            actorType: 'system',
        );

        return $row->fresh();
    }

    /**
     * @return array<string, mixed>
     */
    public function publicPayload(?OrderFraudAssessment $row): array
    {
        if (! $row) {
            return [
                'available' => false,
                'advisory_only' => true,
                'auto_action' => 'none',
                'accuracy_status' => 'UNVERIFIED',
                'message' => 'No fraud assessment recorded for this order yet.',
            ];
        }

        return [
            'available' => true,
            'order_id' => $row->order_id,
            'score' => $row->score,
            'band' => $row->band,
            'reasons' => $row->reasons ?? [],
            'signal_snapshot' => $row->signal_snapshot ?? [],
            'ruleset_version' => $row->ruleset_version,
            'assessed_at' => optional($row->assessed_at)?->toIso8601String(),
            'review_status' => $row->review_status,
            'reviewed_at' => optional($row->reviewed_at)?->toIso8601String(),
            'reviewed_by' => $row->reviewed_by,
            'review_note' => $row->review_note,
            'advisory_only' => true,
            'auto_action' => 'none',
            'accuracy_status' => 'UNVERIFIED',
            'false_positive_note' => 'Scores are heuristic triage aids. Do not reject, cancel, or blacklist solely from this score.',
            'retention_days' => (int) config('shopmind.ai.fraud.retention_days', 180),
        ];
    }

    public function pruneExpiredAssessments(?int $retentionDays = null): int
    {
        $days = $retentionDays ?? (int) config('shopmind.ai.fraud.retention_days', 180);
        if ($days < 1) {
            return 0;
        }

        return OrderFraudAssessment::query()
            ->where('assessed_at', '<', now()->subDays($days))
            ->delete();
    }

    public function updateReview(
        Order $order,
        string $status,
        ?string $note,
        User $actor,
    ): OrderFraudAssessment {
        $row = OrderFraudAssessment::query()->where('order_id', $order->id)->first();
        if (! $row) {
            $row = $this->assess($order);
        }

        $before = [
            'review_status' => $row->review_status,
            'review_note' => $row->review_note,
        ];

        $row->forceFill([
            'review_status' => $status,
            'review_note' => $note,
            'reviewed_by' => $actor->id,
            'reviewed_at' => now(),
        ])->save();

        $this->audit->record(
            action: 'order.fraud.review_updated',
            subject: $order,
            before: $before,
            after: [
                'review_status' => $row->review_status,
                'review_note' => $row->review_note,
                'auto_action' => 'none',
            ],
            actor: $actor,
        );

        return $row->fresh();
    }
}
