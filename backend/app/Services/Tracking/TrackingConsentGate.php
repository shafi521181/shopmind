<?php

namespace App\Services\Tracking;

use App\Models\User;
use App\Services\Crm\ConsentService;

class TrackingConsentGate
{
    public function __construct(
        private readonly ConsentService $consents,
    ) {}

    /**
     * @param  array{analytics?: bool, advertising?: bool}|null  $snapshot
     */
    public function allowsAnalytics(?User $user, ?array $snapshot = null): bool
    {
        if ($user && $this->consents->hasGranted($user, 'analytics')) {
            return true;
        }
        if ($user && $this->consents->latestStatus($user, 'analytics') === 'revoked') {
            return false;
        }

        return (bool) ($snapshot['analytics'] ?? false);
    }

    /**
     * @param  array{analytics?: bool, advertising?: bool}|null  $snapshot
     */
    public function allowsAdvertising(?User $user, ?array $snapshot = null): bool
    {
        if ($user && $this->consents->hasGranted($user, 'advertising')) {
            return true;
        }
        if ($user && $this->consents->latestStatus($user, 'advertising') === 'revoked') {
            return false;
        }

        return (bool) ($snapshot['advertising'] ?? false);
    }
}
