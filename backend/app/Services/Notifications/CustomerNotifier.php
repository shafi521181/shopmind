<?php

namespace App\Services\Notifications;

use App\Models\CustomerNotificationLog;
use App\Models\User;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

/**
 * Transactional customer notifications (orders, payments, returns).
 * Separate from marketing_email consent. Default channel is log — no SMTP.
 */
class CustomerNotifier
{
    /**
     * @param  array<string, mixed>  $payload
     */
    public function notify(
        string $templateKey,
        ?User $user,
        ?string $recipient,
        string $subjectType,
        int $subjectId,
        array $payload = [],
        string $channel = 'log',
    ): CustomerNotificationLog {
        $category = 'transactional';
        $recipientHash = $recipient !== null && $recipient !== ''
            ? hash('sha256', strtolower(trim($recipient)))
            : null;

        Log::info('customer_notification', [
            'category' => $category,
            'template' => $templateKey,
            'recipient_hash' => $recipientHash,
            'subject' => $subjectType.':'.$subjectId,
            'payload' => $this->sanitizePayload($payload),
            'channel' => $channel,
            'marketing_consent_required' => false,
        ]);

        return CustomerNotificationLog::query()->create([
            'user_id' => $user?->id,
            'channel' => $channel,
            'template_key' => $templateKey,
            'subject_type' => $subjectType,
            'subject_id' => $subjectId,
            // Persist recipient for ops delivery logs; never echo secrets in API resources.
            'recipient' => $recipient,
            'payload' => $this->sanitizePayload($payload),
            'status' => 'sent',
            'sent_at' => now(),
        ]);
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    private function sanitizePayload(array $payload): array
    {
        $out = [];
        foreach ($payload as $key => $value) {
            $k = Str::lower((string) $key);
            if (str_contains($k, 'password') || str_contains($k, 'token') || str_contains($k, 'secret')
                || str_contains($k, 'authorization')) {
                $out[$key] = '[redacted]';
                continue;
            }
            if (is_array($value)) {
                $out[$key] = $this->sanitizePayload($value);
                continue;
            }
            $out[$key] = $value;
        }

        return $out;
    }
}
