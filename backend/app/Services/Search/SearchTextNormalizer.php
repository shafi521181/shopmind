<?php

namespace App\Services\Search;

/**
 * Deterministic text cleanup for the search document and lexical queries.
 * This is not translation and not semantic understanding.
 */
class SearchTextNormalizer
{
    private const MAX_LENGTH = 4000;

    public function normalize(?string $value, int $maxLength = self::MAX_LENGTH): string
    {
        $text = (string) $value;
        if (class_exists(\Normalizer::class)) {
            $normalized = \Normalizer::normalize($text, \Normalizer::FORM_KC);
            if (is_string($normalized)) {
                $text = $normalized;
            }
        }

        $text = strtr($text, [
            '০' => '0', '১' => '1', '২' => '2', '৩' => '3', '৪' => '4',
            '৫' => '5', '৬' => '6', '৭' => '7', '৮' => '8', '৯' => '9',
            '৳' => ' taka ',
            'টাকা' => ' taka ',
        ]);
        $text = mb_strtolower($text, 'UTF-8');
        $text = preg_replace('/[^\p{L}\p{N}\.\+\-]+/u', ' ', $text) ?? $text;
        $text = preg_replace('/\s+/u', ' ', $text) ?? $text;

        return mb_substr(trim($text), 0, $maxLength, 'UTF-8');
    }

    /**
     * @return list<string>
     */
    public function tokens(?string $value): array
    {
        $normalized = $this->normalize($value, 200);
        if ($normalized === '') {
            return [];
        }

        $tokens = [];
        foreach (explode(' ', $normalized) as $token) {
            if ($token === '' || isset($tokens[$token])) {
                continue;
            }
            if (mb_strlen($token, 'UTF-8') < 2 && ! preg_match('/\d/u', $token)) {
                continue;
            }
            $tokens[$token] = $token;
            if (count($tokens) >= 12) {
                break;
            }
        }

        return array_values($tokens);
    }
}
