<?php

namespace App\Services\Ai\Reviews;

use App\Services\Ai\Support\PromptInjectionGuard;

/**
 * Offline deterministic review summarizer — extracts recurring tokens from eligible reviews only.
 * Never invents opinions, product claims, or ratings. Never calls OpenAI.
 */
class LocalDeterministicReviewSummaryProvider implements ReviewSummaryProvider
{
    public function __construct(private readonly PromptInjectionGuard $guard) {}

    public function name(): string
    {
        return 'local';
    }

    public function model(): string
    {
        return 'review-theme-v1';
    }

    public function version(): string
    {
        return 'ai-rev-1.0';
    }

    public function available(): bool
    {
        return true;
    }

    public function summarize(int $productId, array $reviews): array
    {
        $count = count($reviews);
        $ratings = array_map(fn (array $r) => (int) $r['rating'], $reviews);
        $avg = $count > 0 ? round(array_sum($ratings) / $count, 2) : 0.0;

        $positiveTexts = [];
        $complaintTexts = [];
        foreach ($reviews as $review) {
            $text = $this->safeText($review);
            if ($text === '') {
                continue;
            }
            $rating = (int) $review['rating'];
            if ($rating >= 4) {
                $positiveTexts[] = $text;
            } elseif ($rating <= 2) {
                $complaintTexts[] = $text;
            }
        }

        $positives = $this->recurringPhrases($positiveTexts, 3);
        $complaints = $this->recurringPhrases($complaintTexts, 3);
        $sentiment = $this->sentimentFromAverage($avg, $positives, $complaints);

        $summary = $this->buildSummary($count, $avg, $sentiment, $positives, $complaints);

        return [
            'overall_sentiment' => $sentiment,
            'average_rating' => $avg,
            'summary_text' => $summary,
            'positives' => $positives,
            'complaints' => $complaints,
            'source_review_count' => $count,
        ];
    }

    /**
     * @param  array{id: int, rating: int, title: ?string, body: ?string}  $review
     */
    private function safeText(array $review): string
    {
        $raw = trim(((string) ($review['title'] ?? '')).' '.((string) ($review['body'] ?? '')));
        if ($raw === '') {
            return '';
        }
        $inspected = $this->guard->inspect($raw);
        // Drop injection-flagged content from theme extraction — do not feed prompts to live models.
        if ($inspected['flagged']) {
            return '';
        }

        return mb_strtolower(trim(preg_replace('/\s+/u', ' ', $inspected['sanitized']) ?? ''));
    }

    /**
     * @param  list<string>  $texts
     * @return list<string>
     */
    private function recurringPhrases(array $texts, int $limit): array
    {
        if ($texts === []) {
            return [];
        }

        $stop = [
            'the', 'and', 'for', 'with', 'this', 'that', 'from', 'have', 'has', 'was', 'were',
            'are', 'but', 'not', 'you', 'your', 'very', 'really', 'just', 'about', 'into',
            'product', 'item', 'order', 'bought', 'purchase', 'review', 'would', 'could',
            'they', 'them', 'their',
        ];

        $freq = [];
        foreach ($texts as $text) {
            preg_match_all('/[\p{L}\p{N}]{3,}/u', $text, $matches);
            $tokens = array_unique($matches[0] ?? []);
            foreach ($tokens as $token) {
                if (in_array($token, $stop, true) || is_numeric($token)) {
                    continue;
                }
                $freq[$token] = ($freq[$token] ?? 0) + 1;
            }
        }

        // Recurring = appears in >=2 reviews when possible; otherwise top single-review themes.
        $threshold = count($texts) >= 2 ? 2 : 1;
        $candidates = array_filter($freq, fn (int $n) => $n >= $threshold);
        if ($candidates === []) {
            $candidates = $freq;
        }
        arsort($candidates);

        $phrases = [];
        foreach (array_keys($candidates) as $token) {
            $phrases[] = $token;
            if (count($phrases) >= $limit) {
                break;
            }
        }

        return $phrases;
    }

    /**
     * @param  list<string>  $positives
     * @param  list<string>  $complaints
     */
    private function sentimentFromAverage(float $avg, array $positives, array $complaints): string
    {
        if ($avg >= 4.0 && $complaints === []) {
            return 'positive';
        }
        if ($avg <= 2.5 && $positives === []) {
            return 'negative';
        }
        if ($avg >= 3.5 && $positives !== [] && $complaints !== []) {
            return 'mixed';
        }
        if ($avg >= 3.5) {
            return 'positive';
        }
        if ($avg < 3.0) {
            return 'negative';
        }

        return 'mixed';
    }

    /**
     * @param  list<string>  $positives
     * @param  list<string>  $complaints
     */
    private function buildSummary(int $count, float $avg, string $sentiment, array $positives, array $complaints): string
    {
        $parts = [
            sprintf('Based on %d approved customer review%s (average %.1f/5).', $count, $count === 1 ? '' : 's', $avg),
            'Overall sentiment: '.$sentiment.'.',
        ];
        if ($positives !== []) {
            $parts[] = 'Recurring positives mentioned: '.implode(', ', $positives).'.';
        }
        if ($complaints !== []) {
            $parts[] = 'Recurring complaints mentioned: '.implode(', ', $complaints).'.';
        }
        if ($positives === [] && $complaints === []) {
            $parts[] = 'No recurring themes met the frequency threshold in eligible review text.';
        }
        $parts[] = 'AI-generated from approved reviews only — not a warranty, stock, or performance guarantee.';

        return implode(' ', $parts);
    }
}
