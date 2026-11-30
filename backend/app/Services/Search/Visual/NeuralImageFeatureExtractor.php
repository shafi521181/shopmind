<?php

namespace App\Services\Search\Visual;

use App\Exceptions\DomainException;

/**
 * Placeholder for future neural visual embeddings (CLIP / vendor APIs).
 * Always unavailable in AI-VIS-1; never makes HTTP calls.
 */
class NeuralImageFeatureExtractor implements ImageFeatureExtractor
{
    public function name(): string
    {
        return 'neural';
    }

    public function model(): string
    {
        return (string) config('shopmind.ai.visual_search.neural_model', 'unwired');
    }

    public function dimensions(): int
    {
        return max(32, min(1024, (int) config('shopmind.ai.visual_search.feature_dimensions', 84)));
    }

    public function available(): bool
    {
        return false;
    }

    public function extractFromPath(string $absolutePath): array
    {
        return $this->refuse();
    }

    public function extractFromBinary(string $binary): array
    {
        return $this->refuse();
    }

    /**
     * @return list<float>
     */
    private function refuse(): array
    {
        if (! config('shopmind.ai.live_calls_authorized')) {
            throw new DomainException(
                'Neural visual embeddings are not authorized. AI_LIVE_CALLS_AUTHORIZED must remain false for this checkpoint.',
                503,
                'visual_live_forbidden',
            );
        }

        throw new DomainException(
            'Neural visual embedding client is not wired. Provider capability unsupported in AI-LIVE-1 — use the local deterministic extractor.',
            503,
            'visual_provider_unavailable',
        );
    }
}
