<?php

namespace App\Services\Commerce\AbandonedCart;

use App\Models\EmailConsentRecord;
use App\Models\User;
use App\Services\Crm\ConsentService;

/**
 * Resolves marketing_email consent for registered users and authorized guest emails.
 */
class EmailConsentLookup
{
    public function __construct(
        private readonly ConsentService $consents,
    ) {}

    public static function normalize(string $email): string
    {
        return strtolower(trim($email));
    }

    public static function hash(string $email): string
    {
        return hash('sha256', self::normalize($email));
    }

    public function recordGuest(
        string $email,
        string $status,
        ?string $source = null,
        ?string $policyVersion = null,
        ?User $user = null,
    ): EmailConsentRecord {
        if (! in_array($status, ['granted', 'revoked'], true)) {
            throw new \InvalidArgumentException('Consent status must be granted or revoked.');
        }

        $normalized = self::normalize($email);

        return EmailConsentRecord::query()->create([
            'email_normalized' => $normalized,
            'email_hash' => self::hash($normalized),
            'purpose' => 'marketing_email',
            'status' => $status,
            'source' => $source,
            'policy_version' => $policyVersion,
            'user_id' => $user?->id,
            'captured_at' => now(),
        ]);
    }

    public function hasMarketingEmailConsent(?User $user, ?string $email): bool
    {
        if ($user !== null && $this->consents->hasGranted($user, 'marketing_email')) {
            return true;
        }

        if ($email === null || trim($email) === '') {
            return false;
        }

        $hash = self::hash($email);
        $latest = EmailConsentRecord::query()
            ->where('email_hash', $hash)
            ->where('purpose', 'marketing_email')
            ->orderByDesc('captured_at')
            ->orderByDesc('id')
            ->first();

        if ($latest?->status === 'granted') {
            return true;
        }

        if ($latest?->status === 'revoked') {
            return false;
        }

        // Authorized guest: matching verified user account with marketing consent.
        $matched = User::query()
            ->whereRaw('LOWER(email) = ?', [self::normalize($email)])
            ->whereNotNull('email_verified_at')
            ->first();

        return $matched !== null && $this->consents->hasGranted($matched, 'marketing_email');
    }

    public function latestStatus(?User $user, ?string $email): string
    {
        if ($user !== null) {
            return $this->consents->latestStatus($user, 'marketing_email') ?? 'not_recorded';
        }

        if ($email === null || trim($email) === '') {
            return 'not_recorded';
        }

        $hash = self::hash($email);
        $status = EmailConsentRecord::query()
            ->where('email_hash', $hash)
            ->where('purpose', 'marketing_email')
            ->orderByDesc('captured_at')
            ->orderByDesc('id')
            ->value('status');

        if (is_string($status)) {
            return $status;
        }

        $matched = User::query()
            ->whereRaw('LOWER(email) = ?', [self::normalize($email)])
            ->whereNotNull('email_verified_at')
            ->first();

        if ($matched) {
            return $this->consents->latestStatus($matched, 'marketing_email') ?? 'not_recorded';
        }

        return 'not_recorded';
    }
}
