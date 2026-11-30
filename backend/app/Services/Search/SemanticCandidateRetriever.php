<?php

namespace App\Services\Search;

use App\Models\Product;
use App\Models\ProductEmbedding;
use App\Models\ProductSearchDocument;
use App\Services\Search\Embeddings\EmbeddingProviderManager;
use App\Services\Search\Vectors\ProductVectorStore;

/**
 * Real cosine-similarity retrieval over stored product embeddings.
 */
class SemanticCandidateRetriever
{
    public function __construct(
        private readonly EmbeddingProviderManager $providers,
        private readonly ProductVectorStore $store,
    ) {}

    public function available(): bool
    {
        if (! (bool) config('shopmind.ai.search.semantic_enabled', false)) {
            return false;
        }

        $provider = $this->providers->driver();
        if (! $provider->available()) {
            return false;
        }

        return $this->store->count() > 0;
    }

    /**
     * @return list<array{product_id: int, score: float}>
     */
    public function search(string $query, int $limit = 20): array
    {
        if (! (bool) config('shopmind.ai.search.semantic_enabled', false)) {
            return [];
        }

        $provider = $this->providers->driver();
        if (! $provider->available()) {
            return [];
        }

        $query = trim($query);
        if ($query === '') {
            return [];
        }

        try {
            $queryVector = $provider->embed($query);
        } catch (\Throwable) {
            return [];
        }

        $rows = $this->store->allForProvider($provider->name(), $provider->model());
        if ($rows === []) {
            return [];
        }

        $scored = [];
        foreach ($rows as $row) {
            /** @var ProductEmbedding $row */
            $vector = $row->vector;
            if (! is_array($vector) || count($vector) !== count($queryVector)) {
                continue;
            }
            $score = $this->cosine($queryVector, $vector);
            if ($score < (float) config('shopmind.ai.search.semantic_min_score', 0.05)) {
                continue;
            }
            $scored[] = [
                'product_id' => (int) $row->product_id,
                'score' => $score,
            ];
        }

        usort($scored, fn (array $a, array $b) => $b['score'] <=> $a['score'] ?: $a['product_id'] <=> $b['product_id']);

        return array_slice($scored, 0, max(1, $limit));
    }

    /**
     * Embed/re-embed a published product from its search document text.
     */
    public function syncProduct(Product $product): string
    {
        if (! (bool) config('shopmind.ai.search.semantic_enabled', false)) {
            $this->store->delete($product->id);

            return 'disabled';
        }

        $provider = $this->providers->driver();
        if (! $provider->available()) {
            return 'provider_unavailable';
        }

        if ($product->trashed() || ! $product->isPubliclyVisible()) {
            $this->store->delete($product->id);

            return 'removed';
        }

        $document = ProductSearchDocument::query()->where('product_id', $product->id)->first();
        if (! $document) {
            $this->store->delete($product->id);

            return 'missing_document';
        }

        $existing = $this->store->find($product->id);
        if ($existing
            && $existing->content_hash === $document->content_hash
            && $existing->provider === $provider->name()
            && $existing->model === $provider->model()
        ) {
            return 'unchanged';
        }

        try {
            $text = trim(($document->title ?? '').' '.($document->searchable_text ?? ''));
            $vector = $provider->embed($text);
        } catch (\Throwable) {
            return 'embed_failed';
        }

        $this->store->upsert(
            $product->id,
            $provider->name(),
            $provider->model(),
            (string) $document->content_hash,
            $vector,
        );

        return 'embedded';
    }

    public function remove(int $productId): void
    {
        $this->store->delete($productId);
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
