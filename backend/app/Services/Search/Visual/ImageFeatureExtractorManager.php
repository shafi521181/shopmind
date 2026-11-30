<?php

namespace App\Services\Search\Visual;

class ImageFeatureExtractorManager
{
    public function __construct(
        private readonly LocalDeterministicImageFeatureExtractor $local,
        private readonly NeuralImageFeatureExtractor $neural,
    ) {}

    public function driver(?string $name = null): ImageFeatureExtractor
    {
        $name ??= (string) config('shopmind.ai.visual_search.provider', 'local');

        return match ($name) {
            'neural', 'openai' => $this->neural,
            default => $this->local,
        };
    }
}
