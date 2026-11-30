<?php

namespace App\Services\Crm\Providers\Concerns;

trait VerifiesMetaSignatures
{
    protected function metaSignatureHeader(array $headers): ?string
    {
        foreach (['X-Hub-Signature-256', 'x-hub-signature-256', 'X-Hub-Signature', 'x-hub-signature'] as $key) {
            if (! empty($headers[$key])) {
                return (string) $headers[$key];
            }
        }

        return null;
    }

    protected function verifyMetaHubSignature(string $rawBody, string $appSecret, array $headers): bool
    {
        if ($appSecret === '') {
            return false;
        }

        $provided = $this->metaSignatureHeader($headers);
        if ($provided === null) {
            return false;
        }

        $expectedSha256 = 'sha256='.hash_hmac('sha256', $rawBody, $appSecret);
        if (str_starts_with(strtolower($provided), 'sha256=')) {
            return hash_equals($expectedSha256, $provided);
        }

        // Legacy sha1 form (Messenger older docs) — still constant-time compare.
        $expectedSha1 = 'sha1='.hash_hmac('sha1', $rawBody, $appSecret);

        return hash_equals($expectedSha1, $provided);
    }

    protected function webhookTimestampFresh(?int $unixTs): bool
    {
        if ($unixTs === null || $unixTs <= 0) {
            return true; // missing timestamp handled by callers if required
        }

        $maxAge = max(60, (int) config('shopmind.crm.webhook_max_age_seconds', 600));

        return abs(time() - $unixTs) <= $maxAge;
    }
}
