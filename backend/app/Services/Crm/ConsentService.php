<?php

namespace App\Services\Crm;

use App\Enums\CrmChannel;
use App\Exceptions\DomainException;
use App\Models\ConsentRecord;
use App\Models\User;
use Illuminate\Support\Collection;

class ConsentService
{
    public function record(User $user, string $purpose, string $status, ?string $source = null, ?string $policyVersion = null): ConsentRecord
    {
        $allowed = config('shopmind.crm.consent_purposes', []);
        if ($allowed !== [] && ! in_array($purpose, $allowed, true)) {
            throw new DomainException('Unknown consent purpose.', 422, 'invalid_consent_purpose');
        }

        if (! in_array($status, ['granted', 'revoked'], true)) {
            throw new DomainException('Consent status must be granted or revoked.', 422, 'invalid_consent_status');
        }

        return ConsentRecord::query()->create([
            'user_id' => $user->id,
            'purpose' => $purpose,
            'status' => $status,
            'source' => $source,
            'policy_version' => $policyVersion,
            'captured_at' => now(),
        ]);
    }

    public function latestStatus(User $user, string $purpose): ?string
    {
        return ConsentRecord::query()
            ->where('user_id', $user->id)
            ->where('purpose', $purpose)
            ->orderByDesc('captured_at')
            ->orderByDesc('id')
            ->value('status');
    }

    public function hasGranted(User $user, string $purpose): bool
    {
        return $this->latestStatus($user, $purpose) === 'granted';
    }

    /**
     * @return Collection<int, array{purpose: string, status: string|null}>
     */
    public function preferences(User $user): Collection
    {
        $purposes = config('shopmind.crm.consent_purposes', []);

        return collect($purposes)->map(fn (string $purpose) => [
            'purpose' => $purpose,
            'status' => $this->latestStatus($user, $purpose),
        ]);
    }

    public function assertOutboundAllowed(User $user, CrmChannel $channel): void
    {
        if (! $channel->requiresOutboundConsent()) {
            return;
        }

        $purpose = $channel->consentPurpose();
        if ($purpose === null || ! $this->hasGranted($user, $purpose)) {
            throw new DomainException(
                "Customer has not granted consent for {$channel->value} messaging.",
                403,
                'consent_required',
            );
        }
    }
}
