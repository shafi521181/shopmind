<?php

namespace App\Services\Crm;

use App\Exceptions\DomainException;
use App\Jobs\DeliverCrmCampaignRecipientJob;
use App\Models\CrmCampaign;
use App\Models\CrmCampaignRecipient;
use App\Models\CrmEmailSuppression;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Str;

class CrmCampaignService
{
    public function __construct(
        private readonly CrmCampaignAudienceService $audience,
        private readonly CrmCampaignMailTransport $transport,
        private readonly ConsentService $consent,
    ) {}

    /**
     * @param  array{name: string, subject: string, body_text: string, customer_segment_id?: int|null, scheduled_at?: string|null, consent_purpose?: string}  $data
     */
    public function create(array $data, ?User $actor = null): CrmCampaign
    {
        return CrmCampaign::query()->create([
            'name' => $data['name'],
            'channel' => 'email',
            'consent_purpose' => $data['consent_purpose']
                ?? (string) config('shopmind.crm.campaigns.consent_purpose', 'marketing_email'),
            'customer_segment_id' => $data['customer_segment_id'] ?? null,
            'subject' => $data['subject'],
            'body_text' => $data['body_text'],
            'status' => ! empty($data['scheduled_at']) ? 'scheduled' : 'draft',
            'scheduled_at' => $data['scheduled_at'] ?? null,
            'created_by' => $actor?->id,
            'meta' => [
                'attribution_note' => 'Delivery metrics only — opens/clicks/revenue are not fabricated.',
            ],
        ]);
    }

    public function schedule(CrmCampaign $campaign, \DateTimeInterface $when): CrmCampaign
    {
        $this->assertMutable($campaign);
        if ($when <= now()) {
            throw new DomainException('Scheduled time must be in the future.', 422, 'invalid_schedule');
        }
        $campaign->scheduled_at = $when;
        $campaign->status = 'scheduled';
        $campaign->save();

        return $campaign->fresh();
    }

    public function pause(CrmCampaign $campaign): CrmCampaign
    {
        if (! in_array($campaign->status, ['sending', 'scheduled'], true)) {
            throw new DomainException('Only scheduled or sending campaigns can be paused.', 422, 'invalid_status');
        }
        $campaign->status = 'paused';
        $campaign->paused_at = now();
        $campaign->save();

        return $campaign->fresh();
    }

    public function resume(CrmCampaign $campaign): CrmCampaign
    {
        if ($campaign->status !== 'paused') {
            throw new DomainException('Only paused campaigns can be resumed.', 422, 'invalid_status');
        }
        $campaign->status = $campaign->scheduled_at && $campaign->scheduled_at->isFuture()
            ? 'scheduled'
            : 'sending';
        $campaign->paused_at = null;
        $campaign->save();

        if ($campaign->status === 'sending') {
            $this->dispatchPending($campaign);
        }

        return $campaign->fresh();
    }

    /**
     * Materialize recipients, queue delivery jobs (mock transport by default).
     */
    public function activate(CrmCampaign $campaign): CrmCampaign
    {
        if (! in_array($campaign->status, ['draft', 'scheduled', 'paused'], true)) {
            throw new DomainException('Campaign cannot be activated from status '.$campaign->status, 422, 'invalid_status');
        }

        if ($campaign->status === 'scheduled' && $campaign->scheduled_at && $campaign->scheduled_at->isFuture()) {
            throw new DomainException('Campaign is scheduled for the future — wait or clear schedule.', 422, 'not_due');
        }

        return DB::transaction(function () use ($campaign) {
            $campaign = CrmCampaign::query()->lockForUpdate()->findOrFail($campaign->id);
            $this->materializeRecipients($campaign);

            $campaign->status = 'sending';
            $campaign->started_at = $campaign->started_at ?? now();
            $campaign->last_error = null;
            $campaign->save();
            $campaign->refreshDeliveryCounts();

            $this->dispatchPending($campaign);

            return $campaign->fresh();
        });
    }

    public function materializeRecipients(CrmCampaign $campaign): int
    {
        $purpose = $campaign->consent_purpose;
        $created = 0;

        foreach ($this->audience->candidateUsers($campaign) as $user) {
            $email = strtolower(trim((string) $user->email));
            $reason = $this->audience->exclusionReason($user, $purpose);
            $idempotency = 'crmc-'.$campaign->id.'-'.$user->id;

            $existing = CrmCampaignRecipient::query()
                ->where('crm_campaign_id', $campaign->id)
                ->where('user_id', $user->id)
                ->first();

            if ($existing) {
                // Never re-send successful deliveries.
                if (in_array($existing->status, ['sent', 'queued'], true)) {
                    continue;
                }
                if ($reason !== null) {
                    $existing->status = 'suppressed';
                    $existing->suppression_reason = $reason;
                    $existing->save();
                } elseif ($existing->status === 'suppressed' || $existing->status === 'failed') {
                    $existing->status = 'pending';
                    $existing->suppression_reason = null;
                    $existing->last_error = null;
                    $existing->save();
                }
                continue;
            }

            CrmCampaignRecipient::query()->create([
                'crm_campaign_id' => $campaign->id,
                'user_id' => $user->id,
                'email' => $email !== '' ? $email : 'invalid@invalid.local',
                'status' => $reason ? 'suppressed' : 'pending',
                'suppression_reason' => $reason,
                'idempotency_key' => $idempotency,
            ]);
            $created++;
        }

        return $created;
    }

    public function dispatchPending(CrmCampaign $campaign): void
    {
        $batch = (int) config('shopmind.crm.campaigns.batch_size', 50);
        $ids = CrmCampaignRecipient::query()
            ->where('crm_campaign_id', $campaign->id)
            ->where('status', 'pending')
            ->orderBy('id')
            ->limit($batch)
            ->pluck('id');

        foreach ($ids as $id) {
            $recipient = CrmCampaignRecipient::query()->find($id);
            if (! $recipient) {
                continue;
            }
            $recipient->status = 'queued';
            $recipient->queued_at = now();
            $recipient->save();
            DeliverCrmCampaignRecipientJob::dispatch($recipient->id);
        }

        $campaign->refreshDeliveryCounts();

        // If nothing left pending/queued and not paused, mark completed.
        $this->maybeComplete($campaign->fresh());
    }

    public function deliverRecipient(int $recipientId): void
    {
        $recipient = CrmCampaignRecipient::query()->with(['campaign', 'user'])->find($recipientId);
        if (! $recipient || ! $recipient->campaign) {
            return;
        }

        $campaign = $recipient->campaign;
        if (in_array($campaign->status, ['paused', 'failed'], true)) {
            return;
        }

        // Idempotent: already sent never resends.
        if ($recipient->status === 'sent') {
            return;
        }

        if ($recipient->status === 'suppressed') {
            $campaign->refreshDeliveryCounts();
            $this->maybeComplete($campaign);

            return;
        }

        $purpose = $campaign->consent_purpose;
        $user = $recipient->user;
        if (! $user) {
            $this->markSuppressed($recipient, 'inactive_account');
            $campaign->refreshDeliveryCounts();
            $this->maybeComplete($campaign);

            return;
        }

        // Re-check consent immediately before delivery.
        $reason = $this->audience->exclusionReason($user, $purpose);
        if ($reason !== null) {
            $this->markSuppressed($recipient, $reason === 'no_consent' ? 'consent_revoked' : $reason);
            $campaign->refreshDeliveryCounts();
            $this->maybeComplete($campaign);

            return;
        }

        $maxAttempts = (int) config('shopmind.crm.campaigns.max_attempts', 3);
        $recipient->attempts = (int) $recipient->attempts + 1;
        $recipient->last_attempt_at = now();
        $recipient->save();

        try {
            $unsub = $this->unsubscribeUrl($user, $purpose, $campaign->id);
            $body = $campaign->body_text."\n\nUnsubscribe: ".$unsub;
            $result = $this->transport->send($recipient->email, [
                'subject' => $campaign->subject,
                'body' => $body,
                'campaign_id' => $campaign->id,
                'recipient_id' => $recipient->id,
                'unsubscribe_url' => $unsub,
            ]);

            if (! ($result['accepted'] ?? false)) {
                throw new DomainException('Transport did not accept message.', 502, 'transport_rejected');
            }

            $recipient->status = 'sent';
            $recipient->sent_at = now();
            $recipient->message_id = $result['message_id'] ?? null;
            $recipient->transport_mode = $result['mode'] ?? $this->transport->mode();
            $recipient->last_error = null;
            $recipient->save();
        } catch (\Throwable $e) {
            if ($recipient->attempts >= $maxAttempts) {
                $recipient->status = 'failed';
                $recipient->last_error = Str::limit($e->getMessage(), 500);
                $recipient->save();
            } else {
                $recipient->status = 'pending';
                $recipient->last_error = Str::limit($e->getMessage(), 500);
                $recipient->save();
                throw $e; // allow job retry/backoff
            }
        }

        $campaign->refreshDeliveryCounts();
        $this->maybeComplete($campaign->fresh());

        // Continue batching remaining pending rows.
        if ($campaign->fresh()->status === 'sending') {
            $this->dispatchPending($campaign->fresh());
        }
    }

    public function unsubscribe(User $user, string $purpose, ?int $campaignId = null, ?string $source = 'unsubscribe_link'): void
    {
        $this->consent->record($user, $purpose, 'revoked', $source);
        CrmEmailSuppression::query()->updateOrCreate(
            [
                'email' => strtolower(trim((string) $user->email)),
                'reason' => 'unsubscribed',
            ],
            [
                'user_id' => $user->id,
                'source' => $source,
                'crm_campaign_id' => $campaignId,
                'suppressed_at' => now(),
            ],
        );
    }

    public function unsubscribeUrl(User $user, string $purpose, ?int $campaignId = null): string
    {
        return URL::temporarySignedRoute(
            'api.v1.campaigns.unsubscribe',
            now()->addDays(30),
            [
                'user' => $user->id,
                'purpose' => $purpose,
                'campaign' => $campaignId,
            ],
        );
    }

    /**
     * Delivery report from actual recipient rows only.
     *
     * @return array<string, mixed>
     */
    public function deliveryReport(CrmCampaign $campaign): array
    {
        $campaign->refreshDeliveryCounts();
        $campaign = $campaign->fresh();

        return [
            'campaign_id' => $campaign->id,
            'status' => $campaign->status,
            'transport_mode' => $this->transport->mode(),
            'live_sends_authorized' => (bool) config('shopmind.crm.campaigns.live_sends_authorized', false),
            'counts' => [
                'queued' => (int) $campaign->queued_count,
                'sent' => (int) $campaign->sent_count,
                'failed' => (int) $campaign->failed_count,
                'suppressed' => (int) $campaign->suppressed_count,
                'pending' => $campaign->recipients()->where('status', 'pending')->count(),
                'total' => $campaign->recipients()->count(),
            ],
            'metric_quality' => [
                'opens' => 'unavailable',
                'clicks' => 'unavailable',
                'revenue' => 'unavailable',
                'note' => 'Counts reflect crm_campaign_recipients only. Attribution stays on promotions analytics.',
            ],
        ];
    }

    private function markSuppressed(CrmCampaignRecipient $recipient, string $reason): void
    {
        $recipient->status = 'suppressed';
        $recipient->suppression_reason = $reason;
        $recipient->save();
    }

    private function maybeComplete(CrmCampaign $campaign): void
    {
        if ($campaign->status !== 'sending') {
            return;
        }

        $open = $campaign->recipients()
            ->whereIn('status', ['pending', 'queued'])
            ->exists();

        if ($open) {
            return;
        }

        $hasFailed = $campaign->recipients()->where('status', 'failed')->exists();
        $hasSent = $campaign->recipients()->where('status', 'sent')->exists();

        $campaign->status = (! $hasSent && $hasFailed) ? 'failed' : 'completed';
        $campaign->completed_at = now();
        if ($campaign->status === 'failed') {
            $campaign->last_error = 'All deliverable recipients failed after retries.';
        }
        $campaign->save();
    }

    private function assertMutable(CrmCampaign $campaign): void
    {
        if (in_array($campaign->status, ['completed', 'failed', 'sending'], true)) {
            throw new DomainException('Campaign is locked in status '.$campaign->status, 422, 'invalid_status');
        }
    }
}
