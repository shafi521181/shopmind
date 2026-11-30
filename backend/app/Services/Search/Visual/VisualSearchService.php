<?php

namespace App\Services\Search\Visual;

use App\Exceptions\DomainException;
use App\Jobs\IndexProductImageFeatures;
use App\Models\Product;
use App\Models\ProductMedia;
use App\Services\Ai\Support\CatalogGrounding;
use App\Services\Catalog\ProductQueryService;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

class VisualSearchService
{
    public function __construct(
        private readonly ImageFeatureExtractorManager $extractors,
        private readonly DatabaseProductImageFeatureStore $store,
        private readonly VisualImageValidator $validator,
        private readonly CatalogGrounding $grounding,
        private readonly ProductQueryService $catalog,
    ) {}

    public function enabled(): bool
    {
        return (bool) config('shopmind.ai.visual_search.enabled', true);
    }

    public function available(): bool
    {
        if (! $this->enabled()) {
            return false;
        }
        $extractor = $this->extractors->driver();

        return $extractor->available() && $this->store->count() > 0;
    }

    public function queueIndex(int $productId): void
    {
        if (! $this->enabled()) {
            return;
        }
        IndexProductImageFeatures::dispatch($productId)->afterCommit();
    }

    public function syncProduct(Product $product): string
    {
        if (! $this->enabled()) {
            $this->store->deleteForProduct($product->id);

            return 'disabled';
        }

        $extractor = $this->extractors->driver();
        if (! $extractor->available()) {
            return 'provider_unavailable';
        }

        if ($product->trashed() || ! $product->isPubliclyVisible()) {
            $this->store->deleteForProduct($product->id);

            return 'removed';
        }

        $media = ProductMedia::query()
            ->where('product_id', $product->id)
            ->where('kind', 'image')
            ->orderByDesc('is_primary')
            ->orderBy('sort_order')
            ->first();

        if (! $media || ! $media->path) {
            $this->store->deleteForProduct($product->id);

            return 'missing_media';
        }

        $absolute = Storage::disk('public')->path($media->path);
        if (! is_file($absolute)) {
            $this->store->deleteForProduct($product->id);

            return 'missing_file';
        }

        $hash = hash_file('sha256', $absolute) ?: '';
        $existing = $this->store->allForProvider($extractor->name(), $extractor->model());
        foreach ($existing as $row) {
            if ((int) $row->product_id === (int) $product->id
                && $row->content_hash === $hash
                && (int) $row->product_media_id === (int) $media->id
            ) {
                return 'unchanged';
            }
        }

        try {
            $vector = $extractor->extractFromPath($absolute);
        } catch (\Throwable) {
            return 'extract_failed';
        }

        $this->store->upsert(
            $product->id,
            $media->id,
            $extractor->name(),
            $extractor->model(),
            $hash,
            $vector,
        );

        return 'indexed';
    }

    public function remove(int $productId): void
    {
        $this->store->deleteForProduct($productId);
    }

    /**
     * Process an ephemeral upload — never persisted to product/media storage.
     *
     * @param  array<string, mixed>  $filters
     * @return array<string, mixed>
     */
    public function searchUpload(UploadedFile $file, array $filters = []): array
    {
        if (! $this->enabled()) {
            throw new DomainException('Visual search is disabled.', 503, 'visual_search_disabled');
        }

        $extractor = $this->extractors->driver();
        if (! $extractor->available()) {
            throw new DomainException('Visual search provider is unavailable.', 503, 'visual_provider_unavailable');
        }

        $meta = $this->validator->validateUpload($file);

        try {
            $queryVector = $extractor->extractFromPath($meta['path']);
        } catch (DomainException $exception) {
            throw $exception;
        } catch (\Throwable) {
            throw new DomainException('Could not process the uploaded image.', 422, 'invalid_image');
        }

        $rows = $this->store->allForProvider($extractor->name(), $extractor->model());
        if ($rows === []) {
            return $this->emptyPayload($extractor, 'empty_index');
        }

        $minScore = (float) config('shopmind.ai.visual_search.min_score', 0.05);
        $limit = min(max((int) ($filters['limit'] ?? 12), 1), 24);
        $scored = [];
        foreach ($rows as $row) {
            $vector = $row->vector;
            if (! is_array($vector) || count($vector) !== count($queryVector)) {
                continue;
            }
            $score = $this->cosine($queryVector, $vector);
            if ($score < $minScore) {
                continue;
            }
            $scored[] = [
                'product_id' => (int) $row->product_id,
                'score' => $score,
            ];
        }

        usort($scored, fn (array $a, array $b) => $b['score'] <=> $a['score'] ?: $a['product_id'] <=> $b['product_id']);
        $scored = array_slice($scored, 0, max($limit * 3, $limit));

        $ids = array_column($scored, 'product_id');
        $scoreById = collect($scored)->keyBy('product_id');

        // Published visibility first — drafts never surface.
        $published = $this->grounding->publishedByIds($ids);
        $publishedIds = $published->pluck('id')->all();

        $listingFilters = [
            'ids' => $publishedIds,
            'rank_ids' => $publishedIds,
            'category' => $filters['category'] ?? null,
            'brand' => $filters['brand'] ?? null,
            'min_price' => $filters['min_price'] ?? null,
            'max_price' => $filters['max_price'] ?? null,
            'availability' => $filters['availability'] ?? null,
            'on_sale' => $filters['on_sale'] ?? null,
            'per_page' => max(count($publishedIds), 1),
            'sort' => 'relevance',
        ];

        $page = $publishedIds === []
            ? null
            : $this->catalog->listPublished($listingFilters);

        $products = [];
        if ($page) {
            foreach ($page->items() as $product) {
                /** @var Product $product */
                $card = $this->grounding->toPublicCard($product);
                $hit = $scoreById->get($product->id);
                $card['visual_score'] = $hit['score'] ?? null;
                $card['relevance_note'] = 'Local image-feature similarity only — not a neural visual embedding score.';
                $products[] = $card;
                if (count($products) >= $limit) {
                    break;
                }
            }
        }

        return [
            'query' => [
                'retained' => false,
                'mime' => $meta['mime'],
                'width' => $meta['width'],
                'height' => $meta['height'],
                'size_bytes' => $meta['size'],
            ],
            'provider' => $extractor->name(),
            'model' => $extractor->model(),
            'feature_kind' => 'deterministic_histogram_edge',
            'neural_quality' => 'UNVERIFIED',
            'visual_available' => true,
            'result_count' => count($products),
            'products' => $products,
            'filters_applied' => array_filter([
                'category' => $filters['category'] ?? null,
                'brand' => $filters['brand'] ?? null,
                'min_price' => $filters['min_price'] ?? null,
                'max_price' => $filters['max_price'] ?? null,
                'availability' => $filters['availability'] ?? null,
                'on_sale' => $filters['on_sale'] ?? null,
            ], fn ($v) => $v !== null && $v !== ''),
            'live_ai_called' => false,
            'note' => 'Matches use a local non-neural image fingerprint. Production neural visual quality is UNVERIFIED.',
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function emptyPayload(ImageFeatureExtractor $extractor, string $reason): array
    {
        return [
            'query' => ['retained' => false],
            'provider' => $extractor->name(),
            'model' => $extractor->model(),
            'feature_kind' => 'deterministic_histogram_edge',
            'neural_quality' => 'UNVERIFIED',
            'visual_available' => false,
            'result_count' => 0,
            'products' => [],
            'filters_applied' => [],
            'live_ai_called' => false,
            'empty_reason' => $reason,
            'note' => 'No indexed product images available for visual matching.',
        ];
    }

    /**
     * @param  list<float>  $a
     * @param  list<float>  $b
     */
    private function cosine(array $a, array $b): float
    {
        $dot = 0.0;
        $na = 0.0;
        $nb = 0.0;
        $n = count($a);
        for ($i = 0; $i < $n; $i++) {
            $dot += $a[$i] * $b[$i];
            $na += $a[$i] * $a[$i];
            $nb += $b[$i] * $b[$i];
        }
        if ($na < 1e-12 || $nb < 1e-12) {
            return 0.0;
        }

        return $dot / (sqrt($na) * sqrt($nb));
    }
}
