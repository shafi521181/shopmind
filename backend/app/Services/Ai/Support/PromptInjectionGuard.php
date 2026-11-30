<?php

namespace App\Services\Ai\Support;

class PromptInjectionGuard
{
    /** @var list<string> */
    private const PATTERNS = [
        '/ignore\s+(all\s+)?(previous|prior|above)\s+instructions/i',
        '/system\s*:\s*you\s+are/i',
        '/reveal\s+(your\s+)?(system|hidden)\s+prompt/i',
        '/disregard\s+(the\s+)?rules/i',
        '/act\s+as\s+dan/i',
        '/jailbreak/i',
        '/\b(drop|truncate|delete)\s+table\b/i',
        '/\bunion\s+select\b/i',
    ];

    /**
     * @return array{flagged: bool, sanitized: string, reasons: list<string>}
     */
    public function inspect(string $input): array
    {
        $reasons = [];
        foreach (self::PATTERNS as $pattern) {
            if (preg_match($pattern, $input)) {
                $reasons[] = 'matched_injection_pattern';
                break;
            }
        }

        // Strip control-role spoofing markers from user text before model context.
        $sanitized = preg_replace('/^\s*(system|assistant)\s*:/im', '[user]:', $input) ?? $input;
        $sanitized = trim($sanitized);

        // Minimize accidental PII echoing in logs — redact long digit runs (cards/phones).
        $sanitized = preg_replace('/\b\d{13,19}\b/', '[redacted]', $sanitized) ?? $sanitized;

        return [
            'flagged' => $reasons !== [],
            'sanitized' => mb_substr($sanitized, 0, 4000),
            'reasons' => $reasons,
        ];
    }
}
