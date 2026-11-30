<?php

namespace App\Services\Ai\Reviews;

use App\Exceptions\DomainException;
use App\Services\Ai\Providers\OpenAiHttpClient;
use App\Services\Ai\Providers\OpenAiProvider;
use App\Services\Ai\Support\PromptInjectionGuard;

/**
 * OpenAI review summarization (AI-LIVE-1).
 * Structured JSON only; falls back refused without authorization.
 * Never invents ratings or product claims beyond approved review text.
 */
class OpenAiReviewSummaryProvider implements ReviewSummaryProvider
{
    public function __construct(
        private readonly OpenAiHttpClient $http,
        private readonly OpenAiProvider $llm,
        private readonly PromptInjectionGuard $guard,
    ) {}

    public function name(): string
    {
        return 'openai';
    }

    public function model(): string
    {
        return (string) config('shopmind.ai.openai.model', 'gpt-4o-mini');
    }

    public function version(): string
    {
        return 'ai-live-1.0-openai-reviews';
    }

    public function available(): bool
    {
        return $this->http->credentialsReady() && $this->http->liveAuthorized();
    }

    public function summarize(int $productId, array $reviews): array
    {
        if ($reviews === []) {
            throw new DomainException('No eligible reviews to summarize.', 422, 'review_summary_empty');
        }

        $safeReviews = [];
        foreach (array_slice($reviews, 0, 40) as $review) {
            $title = $this->safeField($review['title'] ?? null);
            $body = $this->safeField($review['body'] ?? null);
            $safeReviews[] = [
                'rating' => max(1, min(5, (int) ($review['rating'] ?? 0))),
                'title' => $title,
                'body' => mb_substr($body, 0, 400),
            ];
        }

        $count = count($safeReviews);
        $avg = round(array_sum(array_column($safeReviews, 'rating')) / max(1, $count), 2);

        $completion = $this->llm->complete([
            [
                'role' => 'system',
                'content' => 'Summarize only the provided customer reviews. '
                    .'Return JSON with keys: overall_sentiment (positive|mixed|negative|neutral), '
                    .'summary_text, positives (array of short phrases), complaints (array of short phrases). '
                    .'Do not invent product specs, prices, warranties, or claims absent from the reviews. '
                    .'Do not include customer names, phones, emails, or payment details.',
            ],
            [
                'role' => 'user',
                'content' => json_encode([
                    'product_id' => $productId,
                    'average_rating' => $avg,
                    'reviews' => $safeReviews,
                ], JSON_UNESCAPED_UNICODE),
            ],
        ], [
            'temperature' => 0.1,
            'max_tokens' => 500,
            'response_format' => ['type' => 'json_object'],
        ]);

        $structured = $completion['structured'];
        if (! is_array($structured)) {
            throw new DomainException('OpenAI review summary was not valid JSON.', 502, 'review_summary_malformed');
        }

        $sentiment = strtolower((string) ($structured['overall_sentiment'] ?? 'neutral'));
        if (! in_array($sentiment, ['positive', 'mixed', 'negative', 'neutral'], true)) {
            $sentiment = 'neutral';
        }

        $summary = trim((string) ($structured['summary_text'] ?? ''));
        if ($summary === '' || mb_strlen($summary) > 2000) {
            throw new DomainException('OpenAI review summary text failed validation.', 502, 'review_summary_malformed');
        }

        return [
            'overall_sentiment' => $sentiment,
            'average_rating' => $avg,
            'summary_text' => (string) ($this->guard->inspect($summary)['sanitized'] ?? $summary),
            'positives' => $this->stringList($structured['positives'] ?? [], 5),
            'complaints' => $this->stringList($structured['complaints'] ?? [], 5),
            'source_review_count' => $count,
        ];
    }

    private function safeField(mixed $value): string
    {
        if (! is_string($value) || trim($value) === '') {
            return '';
        }
        $inspected = $this->guard->inspect($value);
        if ($inspected['flagged']) {
            return '';
        }

        return trim((string) ($inspected['sanitized'] ?? ''));
    }

    /**
     * @param  mixed  $value
     * @return list<string>
     */
    private function stringList(mixed $value, int $max): array
    {
        if (! is_array($value)) {
            return [];
        }
        $out = [];
        foreach ($value as $item) {
            if (! is_string($item)) {
                continue;
            }
            $inspected = $this->guard->inspect($item);
            $text = trim((string) ($inspected['sanitized'] ?? $item));
            if ($text === '' || $inspected['flagged']) {
                continue;
            }
            $out[] = mb_substr($text, 0, 120);
            if (count($out) >= $max) {
                break;
            }
        }

        return $out;
    }
}
