<?php

namespace App\Services\Ai\Reviews;

class ReviewSummaryProviderManager
{
    public function __construct(
        private readonly LocalDeterministicReviewSummaryProvider $local,
        private readonly OpenAiReviewSummaryProvider $openai,
    ) {}

    public function driver(?string $name = null): ReviewSummaryProvider
    {
        $name ??= (string) config('shopmind.ai.review_summary.provider', 'local');

        return match ($name) {
            'openai' => $this->openai,
            default => $this->local,
        };
    }
}
