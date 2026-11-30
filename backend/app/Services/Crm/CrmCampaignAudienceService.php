<?php

namespace App\Services\Crm;

use App\Enums\UserType;
use App\Exceptions\DomainException;
use App\Models\CrmCampaign;
use App\Models\CrmEmailSuppression;
use App\Models\CustomerSegment;
use App\Models\CustomerSegmentMember;
use App\Models\User;
use Illuminate\Support\Collection;

class CrmCampaignAudienceService
{
    public function __construct(
        private readonly ConsentService $consent,
    ) {}

    /**
     * Preview eligible recipients with exclusion tallies (no persistence).
     *
     * @return array{
     *   eligible_count: int,
     *   excluded_count: int,
     *   exclusions: array<string, int>,
     *   sample_eligible: list<array{user_id: int, email: string}>,
     *   consent_purpose: string
     * }
     */
    public function preview(CrmCampaign $campaign, int $sampleLimit = 10): array
    {
        $purpose = $campaign->consent_purpose ?: (string) config('shopmind.crm.campaigns.consent_purpose', 'marketing_email');
        $candidates = $this->candidateUsers($campaign);
        $exclusions = [];
        $eligible = [];

        foreach ($candidates as $user) {
            $reason = $this->exclusionReason($user, $purpose);
            if ($reason !== null) {
                $exclusions[$reason] = ($exclusions[$reason] ?? 0) + 1;
                continue;
            }
            $eligible[] = [
                'user_id' => (int) $user->id,
                'email' => (string) $user->email,
            ];
        }

        return [
            'eligible_count' => count($eligible),
            'excluded_count' => array_sum($exclusions),
            'exclusions' => $exclusions,
            'sample_eligible' => array_slice($eligible, 0, max(1, $sampleLimit)),
            'consent_purpose' => $purpose,
            'segment_id' => $campaign->customer_segment_id,
            'transport_mode' => app(CrmCampaignMailTransport::class)->mode(),
            'live_sends_authorized' => (bool) config('shopmind.crm.campaigns.live_sends_authorized', false),
        ];
    }

    /**
     * @return Collection<int, User>
     */
    public function candidateUsers(CrmCampaign $campaign): Collection
    {
        if ($campaign->customer_segment_id) {
            $segment = CustomerSegment::query()->find($campaign->customer_segment_id);
            if (! $segment || ! $segment->is_active) {
                throw new DomainException('Campaign segment is missing or inactive.', 422, 'segment_unavailable');
            }

            $memberIds = CustomerSegmentMember::query()
                ->where('customer_segment_id', $segment->id)
                ->pluck('user_id');

            return User::query()
                ->where('type', UserType::Customer)
                ->whereIn('id', $memberIds)
                ->orderBy('id')
                ->get();
        }

        return User::query()
            ->where('type', UserType::Customer)
            ->orderBy('id')
            ->get();
    }

    public function exclusionReason(User $user, string $purpose): ?string
    {
        $email = strtolower(trim((string) $user->email));
        if ($email === '' || ! filter_var($email, FILTER_VALIDATE_EMAIL)) {
            return 'invalid_email';
        }

        $status = $user->status instanceof \BackedEnum ? $user->status->value : (string) $user->status;
        if ($status !== '' && $status !== 'active') {
            return 'inactive_account';
        }

        if (CrmEmailSuppression::query()
            ->where(function ($q) use ($user, $email): void {
                $q->where('user_id', $user->id)
                    ->orWhere('email', $email);
            })
            ->whereIn('reason', ['unsubscribed', 'bounced', 'invalid', 'manual'])
            ->exists()) {
            return 'suppressed';
        }

        if (! $this->consent->hasGranted($user, $purpose)) {
            return 'no_consent';
        }

        return null;
    }

    public function assertStillEligible(User $user, string $purpose): void
    {
        $reason = $this->exclusionReason($user, $purpose);
        if ($reason !== null) {
            throw new DomainException(
                "Recipient is no longer eligible ({$reason}).",
                422,
                'recipient_ineligible',
            );
        }
    }
}
