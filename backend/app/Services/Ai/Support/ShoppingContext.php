<?php

namespace App\Services\Ai\Support;

use App\Models\AiSession;

/**
 * Keeps budget, category, and variant preferences for short follow-ups in one session.
 */
class ShoppingContext
{
    /** @var list<string> */
    private const NOISE = [
        'only', 'ones', 'one', 'just', 'the', 'a', 'an', 'please', 'show', 'me',
        'do', 'you', 'have', 'any', 'size', 'color', 'colour', 'it', 'them', 'those',
    ];

    /**
     * @param  array<string, mixed>  $extracted
     * @return array<string, mixed>
     */
    public function apply(AiSession $session, array $extracted): array
    {
        $previous = is_array($session->context['shopping'] ?? null) ? $session->context['shopping'] : [];
        $filters = is_array($extracted['filters'] ?? null) ? $extracted['filters'] : [];
        $prefs = is_array($extracted['preferences'] ?? null) ? $extracted['preferences'] : [];
        $query = trim((string) ($filters['q'] ?? ''));

        if ($previous !== [] && $this->noiseOnly($query) && ! $this->namesSubject($filters)) {
            foreach (['max_price', 'min_price', 'category', 'brand', 'on_sale', 'availability'] as $key) {
                if (($filters[$key] ?? null) === null || $filters[$key] === '') {
                    if (array_key_exists($key, $previous)) {
                        $filters[$key] = $previous[$key];
                    }
                }
            }
            $filters['q'] = $previous['q'] ?? $filters['q'] ?? null;
            if (empty($prefs['color']) && ! empty($previous['color'])) {
                $prefs['color'] = $previous['color'];
            }
            if (empty($prefs['size']) && ! empty($previous['size'])) {
                $prefs['size'] = $previous['size'];
            }
        }

        $shopping = array_filter([
            'q' => $filters['q'] ?? null,
            'max_price' => $filters['max_price'] ?? null,
            'min_price' => $filters['min_price'] ?? null,
            'category' => $filters['category'] ?? null,
            'brand' => $filters['brand'] ?? null,
            'on_sale' => $filters['on_sale'] ?? null,
            'availability' => $filters['availability'] ?? null,
            'color' => $prefs['color'] ?? null,
            'size' => $prefs['size'] ?? null,
        ], fn ($value) => $value !== null && $value !== '');

        $context = $session->context ?? [];
        $context['shopping'] = $shopping;
        $session->context = $context;
        $session->save();

        if (! empty($prefs['color'])) {
            $filters['variant_color'] = $prefs['color'];
        }
        if (! empty($prefs['size'])) {
            $filters['variant_size'] = $prefs['size'];
        }

        $extracted['filters'] = $filters;
        $extracted['preferences'] = $prefs;
        if (isset($filters['max_price'])) {
            $extracted['budget_minor'] = (int) $filters['max_price'];
        }

        return $extracted;
    }

    /**
     * A category or brand in this turn is a new subject.
     * Color-only follow-ups such as "Only black" do not count.
     *
     * @param  array<string, mixed>  $filters
     */
    private function namesSubject(array $filters): bool
    {
        return ! empty($filters['category']) || ! empty($filters['brand']);
    }

    private function noiseOnly(string $query): bool
    {
        if ($query === '') {
            return true;
        }

        $words = preg_split('/\s+/u', mb_strtolower($query)) ?: [];
        foreach ($words as $word) {
            if ($word !== '' && ! in_array($word, self::NOISE, true)) {
                return false;
            }
        }

        return true;
    }
}
