<?php

namespace App\Services\Ai\Reviews;

interface ReviewSummaryProvider
{
    public function name(): string;

    public function model(): string;

    public function version(): string;

    public function available(): bool;

    /**
     * @param  list<array{id: int, rating: int, title: ?string, body: ?string}>  $reviews
     * @return array{
     *   overall_sentiment: string,
     *   average_rating: float,
     *   summary_text: string,
     *   positives: list<string>,
     *   complaints: list<string>,
     *   source_review_count: int
     * }
     */
    public function summarize(int $productId, array $reviews): array;
}
