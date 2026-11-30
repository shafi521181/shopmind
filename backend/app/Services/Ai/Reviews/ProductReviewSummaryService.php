<?php

namespace App\Services\Ai\Reviews;

use App\Jobs\GenerateProductReviewSummary;
use App\Models\Product;
use App\Models\ProductReviewSummary;
use App\Models\Review;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\RateLimiter;

class ProductReviewSummaryService
{
    public function __construct(
        private readonly ReviewSummaryProviderManager $providers,
    ) {}

    public function minReviews(): int
    {
        return max(1, (int) config('shopmind.ai.review_summary.min_reviews', 3));
    }

    public function enabled(): bool
    {
        return (bool) config('shopmind.ai.review_summary.enabled', true);
    }

    /**
     * @return list<array{id: int, rating: int, title: ?string, body: ?string, updated_at: string}>
     */
    public function eligibleReviews(int $productId): array
    {
        return Review::query()
            ->forProduct($productId)
            ->approved()
            ->orderBy('id')
            ->get(['id', 'product_id', 'rating', 'title', 'body', 'updated_at', 'status'])
            ->map(fn (Review $review) => [
                'id' => (int) $review->id,
                'rating' => (int) $review->rating,
                'title' => $review->title,
                'body' => $review->body,
                'updated_at' => optional($review->updated_at)?->toIso8601String() ?? '',
            ])
            ->all();
    }

    /**
     * @param  list<array{id: int, rating: int, title: ?string, body: ?string, updated_at?: string}>  $reviews
     */
    public function contentHash(array $reviews): string
    {
        $payload = array_map(fn (array $r) => [
            'id' => (int) $r['id'],
            'rating' => (int) $r['rating'],
            'title' => (string) ($r['title'] ?? ''),
            'body' => (string) ($r['body'] ?? ''),
            'updated_at' => (string) ($r['updated_at'] ?? ''),
        ], $reviews);

        return hash('sha256', json_encode($payload, JSON_UNESCAPED_UNICODE));
    }

    public function invalidate(int $productId): ProductReviewSummary
    {
        $row = ProductReviewSummary::query()->firstOrNew(['product_id' => $productId]);
        $row->forceFill([
            'status' => 'stale',
            'error_message' => null,
        ])->save();

        $this->queueGeneration($productId);

        return $row->fresh();
    }

    public function queueGeneration(int $productId): bool
    {
        if (! $this->enabled()) {
            return false;
        }

        $key = 'review-summary:queue:'.$productId;
        if (RateLimiter::tooManyAttempts($key, (int) config('shopmind.ai.review_summary.queue_per_minute', 6))) {
            return false;
        }
        RateLimiter::hit($key, 60);

        $lock = Cache::lock('review-summary:lock:'.$productId, 10);
        if (! $lock->get()) {
            return false;
        }

        try {
            GenerateProductReviewSummary::dispatch($productId)->afterCommit();
        } finally {
            $lock->release();
        }

        return true;
    }

    public function generate(int $productId): ProductReviewSummary
    {
        $product = Product::query()->findOrFail($productId);
        $reviews = $this->eligibleReviews($product->id);
        $hash = $this->contentHash($reviews);
        $existing = ProductReviewSummary::query()->where('product_id', $product->id)->first();

        if ($existing
            && $existing->status === 'ready'
            && $existing->source_content_hash === $hash
            && (int) $existing->source_review_count === count($reviews)
        ) {
            return $existing;
        }

        $row = $existing ?? new ProductReviewSummary(['product_id' => $product->id]);

        if (count($reviews) < $this->minReviews()) {
            $row->forceFill([
                'status' => 'insufficient',
                'source_review_count' => count($reviews),
                'source_content_hash' => $hash,
                'overall_sentiment' => null,
                'average_rating' => null,
                'summary_text' => null,
                'positives' => [],
                'complaints' => [],
                'provider' => $this->providers->driver()->name(),
                'model' => $this->providers->driver()->model(),
                'summary_version' => $this->providers->driver()->version(),
                'is_ai_generated' => false,
                'label' => null,
                'error_message' => null,
                'generated_at' => now(),
            ])->save();

            return $row->fresh();
        }

        $provider = $this->providers->driver();
        if (! $provider->available()) {
            $row->forceFill([
                'status' => 'failed',
                'source_review_count' => count($reviews),
                'source_content_hash' => $hash,
                'error_message' => 'Review summary provider unavailable.',
                'provider' => $provider->name(),
                'model' => $provider->model(),
                'summary_version' => $provider->version(),
                'is_ai_generated' => false,
                'generated_at' => now(),
            ])->save();

            return $row->fresh();
        }

        try {
            $result = $provider->summarize($product->id, $reviews);
        } catch (\Throwable $exception) {
            $row->forceFill([
                'status' => 'failed',
                'source_review_count' => count($reviews),
                'source_content_hash' => $hash,
                'error_message' => mb_substr($exception->getMessage(), 0, 500),
                'provider' => $provider->name(),
                'model' => $provider->model(),
                'summary_version' => $provider->version(),
                'is_ai_generated' => false,
                'generated_at' => now(),
            ])->save();

            return $row->fresh();
        }

        $row->forceFill([
            'status' => 'ready',
            'source_review_count' => (int) $result['source_review_count'],
            'source_content_hash' => $hash,
            'overall_sentiment' => $result['overall_sentiment'],
            'average_rating' => $result['average_rating'],
            'summary_text' => $result['summary_text'],
            'positives' => $result['positives'],
            'complaints' => $result['complaints'],
            'provider' => $provider->name(),
            'model' => $provider->model(),
            'summary_version' => $provider->version(),
            'is_ai_generated' => true,
            'label' => (string) config(
                'shopmind.ai.review_summary.label',
                'AI-generated from approved customer reviews'
            ),
            'error_message' => null,
            'generated_at' => now(),
        ])->save();

        return $row->fresh();
    }

    /**
     * @return array<string, mixed>
     */
    public function publicPayload(Product $product, ?ProductReviewSummary $summary = null, bool $queueIfNeeded = true): array
    {
        $summary ??= ProductReviewSummary::query()->where('product_id', $product->id)->first();
        $eligible = $this->eligibleReviews($product->id);
        $hash = $this->contentHash($eligible);
        $liveCount = count($eligible);

        if (! $this->enabled()) {
            return $this->emptyState($product, 'disabled', $liveCount, 'Review summaries are disabled.');
        }

        $needsRefresh = $summary === null
            || $summary->status === 'stale'
            || $summary->status === 'pending'
            || ($summary->source_content_hash !== null && $summary->source_content_hash !== $hash)
            || (int) ($summary->source_review_count ?? -1) !== $liveCount;

        if ($needsRefresh && $queueIfNeeded) {
            if ($summary === null) {
                $summary = ProductReviewSummary::query()->create([
                    'product_id' => $product->id,
                    'status' => 'pending',
                    'source_review_count' => $liveCount,
                    'source_content_hash' => $hash,
                    'is_ai_generated' => false,
                ]);
            } elseif ($summary->status !== 'pending') {
                $summary->forceFill([
                    'status' => $summary->status === 'ready' ? 'stale' : $summary->status,
                ])->save();
            }
            $this->queueGeneration($product->id);
            $summary = $summary->fresh();
        }

        if ($summary === null) {
            return $this->emptyState($product, 'pending', $liveCount, null);
        }

        if ($summary->status === 'insufficient' || $liveCount < $this->minReviews()) {
            return [
                'product_id' => $product->id,
                'product_slug' => $product->slug,
                'status' => 'insufficient',
                'message' => 'Not enough reviews to summarize',
                'source_review_count' => $liveCount,
                'min_reviews' => $this->minReviews(),
                'overall_sentiment' => null,
                'average_rating' => null,
                'summary_text' => null,
                'positives' => [],
                'complaints' => [],
                'is_ai_generated' => false,
                'label' => null,
                'provider' => $summary->provider,
                'model' => $summary->model,
                'summary_version' => $summary->summary_version,
                'generated_at' => optional($summary->generated_at)?->toIso8601String(),
            ];
        }

        if ($summary->status === 'failed') {
            return [
                'product_id' => $product->id,
                'product_slug' => $product->slug,
                'status' => 'failed',
                'message' => 'Review summary is temporarily unavailable.',
                'source_review_count' => $liveCount,
                'min_reviews' => $this->minReviews(),
                'overall_sentiment' => null,
                'average_rating' => null,
                'summary_text' => null,
                'positives' => [],
                'complaints' => [],
                'is_ai_generated' => false,
                'label' => null,
                'provider' => $summary->provider,
                'model' => $summary->model,
                'summary_version' => $summary->summary_version,
                'generated_at' => optional($summary->generated_at)?->toIso8601String(),
            ];
        }

        if ($summary->status !== 'ready') {
            return [
                'product_id' => $product->id,
                'product_slug' => $product->slug,
                'status' => $summary->status,
                'message' => $summary->status === 'stale'
                    ? 'Review summary is refreshing.'
                    : 'Review summary is generating.',
                'source_review_count' => $liveCount,
                'min_reviews' => $this->minReviews(),
                'overall_sentiment' => $summary->overall_sentiment,
                'average_rating' => $summary->average_rating,
                'summary_text' => $summary->status === 'stale' ? $summary->summary_text : null,
                'positives' => $summary->status === 'stale' ? ($summary->positives ?? []) : [],
                'complaints' => $summary->status === 'stale' ? ($summary->complaints ?? []) : [],
                'is_ai_generated' => (bool) $summary->is_ai_generated && $summary->status === 'stale',
                'label' => $summary->status === 'stale' ? $summary->label : null,
                'provider' => $summary->provider,
                'model' => $summary->model,
                'summary_version' => $summary->summary_version,
                'generated_at' => optional($summary->generated_at)?->toIso8601String(),
            ];
        }

        return [
            'product_id' => $product->id,
            'product_slug' => $product->slug,
            'status' => 'ready',
            'message' => null,
            'source_review_count' => (int) $summary->source_review_count,
            'min_reviews' => $this->minReviews(),
            'overall_sentiment' => $summary->overall_sentiment,
            'average_rating' => $summary->average_rating,
            'summary_text' => $summary->summary_text,
            'positives' => $summary->positives ?? [],
            'complaints' => $summary->complaints ?? [],
            'is_ai_generated' => true,
            'label' => $summary->label ?? 'AI-generated from approved customer reviews',
            'provider' => $summary->provider,
            'model' => $summary->model,
            'summary_version' => $summary->summary_version,
            'generated_at' => optional($summary->generated_at)?->toIso8601String(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function emptyState(Product $product, string $status, int $liveCount, ?string $message): array
    {
        return [
            'product_id' => $product->id,
            'product_slug' => $product->slug,
            'status' => $status,
            'message' => $message,
            'source_review_count' => $liveCount,
            'min_reviews' => $this->minReviews(),
            'overall_sentiment' => null,
            'average_rating' => null,
            'summary_text' => null,
            'positives' => [],
            'complaints' => [],
            'is_ai_generated' => false,
            'label' => null,
            'provider' => null,
            'model' => null,
            'summary_version' => null,
            'generated_at' => null,
        ];
    }
}
