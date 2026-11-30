<?php

namespace App\Services\Ai\Search;

use App\Models\Product;
use App\Models\ProductSearchDocument;
use App\Services\Ai\Contracts\CatalogSearchIndex;
use App\Services\Catalog\ProductQueryService;
use App\Services\Search\DisabledSemanticRetrieval;
use App\Services\Search\LexicalCandidateRetriever;

/**
 * Always-available fallback. Used when Meilisearch is disabled or unreachable.
 * Hybrid mode merges lexical + vector candidates, then applies MySQL published filters.
 */
class SqlCatalogSearchIndex implements CatalogSearchIndex
{
    public function __construct(
        private readonly ProductQueryService $catalog,
        private readonly LexicalCandidateRetriever $lexical,
        private readonly DisabledSemanticRetrieval $semantic,
    ) {}

    public function driver(): string
    {
        return 'mysql_sql';
    }

    public function isAvailable(): bool
    {
        return true;
    }

    public function search(array $filters): array
    {
        $limit = min(max((int) ($filters['limit'] ?? 8), 1), 20);
        $listing = [
            'q' => $filters['q'] ?? null,
            'category' => $filters['category'] ?? null,
            'brand' => $filters['brand'] ?? null,
            'min_price' => $filters['min_price'] ?? null,
            'max_price' => $filters['max_price'] ?? null,
            'on_sale' => $filters['on_sale'] ?? null,
            'availability' => $filters['availability'] ?? null,
            'variant_color' => $filters['variant_color'] ?? null,
            'variant_size' => $filters['variant_size'] ?? null,
            'sort' => ($filters['min_price'] ?? null) !== null ? 'price_asc' : ($filters['sort'] ?? 'newest'),
            'per_page' => $limit,
        ];
        $source = 'mysql_sql';
        $scored = [];
        $retrievalMode = (string) config('shopmind.ai.search.mode', 'lexical_enhanced');
        $this->lastRetrievalMode = $retrievalMode;
        $queryText = trim((string) ($filters['q'] ?? ''));
        if ($queryText !== '' && ProductSearchDocument::query()->exists()) {
            $lexical = $this->lexical->search($queryText, 50);
            $semanticHits = $this->semantic->available()
                ? $this->semantic->search($queryText, 20)
                : [];

            if ($lexical['hits'] === [] && $semanticHits === []) {
                return [];
            }

            $scored = $this->mergeScores($lexical['hits'], $semanticHits);
            if ($semanticHits !== []) {
                $retrievalMode = 'hybrid_lexical_vector';
                $source = 'hybrid_search_documents';
            } else {
                $source = 'product_search_documents';
            }

            $listing['ids'] = array_keys($scored);
            $listing['q'] = null;
            $listing['per_page'] = max(count($listing['ids']), 1);
        }
        $page = $this->catalog->listPublished($listing);

        $hits = [];
        $rank = 0;
        foreach ($page->items() as $product) {
            /** @var Product $product */
            $known = $scored[$product->id] ?? null;
            $hits[] = [
                'product_id' => $product->id,
                'score' => $known ? (float) $known['score'] : (1.0 - ($rank * 0.01)),
                'source' => $source,
                'lexical_score' => $known['lexical_score'] ?? null,
                'semantic_score' => $known['semantic_score'] ?? null,
            ];
            $rank++;
        }

        if ($scored !== []) {
            usort($hits, function (array $left, array $right): int {
                $score = $right['score'] <=> $left['score'];

                return $score !== 0 ? $score : $left['product_id'] <=> $right['product_id'];
            });
        }

        $this->lastRetrievalMode = $retrievalMode;

        return array_slice($hits, 0, $limit);
    }

    public string $lastRetrievalMode = 'lexical_enhanced';

    /**
     * @param  list<array{product_id: int, score: float}>  $lexicalHits
     * @param  list<array{product_id: int, score: float}>  $semanticHits
     * @return array<int, array{score: float, lexical_score: float|null, semantic_score: float|null}>
     */
    private function mergeScores(array $lexicalHits, array $semanticHits): array
    {
        $lexW = (float) config('shopmind.ai.search.hybrid_lexical_weight', 0.55);
        $semW = (float) config('shopmind.ai.search.hybrid_semantic_weight', 0.45);
        $sum = max(0.0001, $lexW + $semW);
        $lexW /= $sum;
        $semW /= $sum;

        $merged = [];
        foreach ($lexicalHits as $hit) {
            $id = (int) $hit['product_id'];
            $merged[$id] = [
                'score' => 0.0,
                'lexical_score' => (float) $hit['score'],
                'semantic_score' => null,
            ];
        }
        foreach ($semanticHits as $hit) {
            $id = (int) $hit['product_id'];
            $merged[$id] ??= [
                'score' => 0.0,
                'lexical_score' => null,
                'semantic_score' => null,
            ];
            $merged[$id]['semantic_score'] = (float) $hit['score'];
        }

        $maxLex = max(0.0001, ...array_map(fn ($r) => (float) ($r['lexical_score'] ?? 0), $merged));
        $maxSem = max(0.0001, ...array_map(fn ($r) => (float) ($r['semantic_score'] ?? 0), $merged));

        foreach ($merged as $id => $row) {
            $lex = $row['lexical_score'] !== null ? ((float) $row['lexical_score'] / $maxLex) : 0.0;
            $sem = $row['semantic_score'] !== null ? ((float) $row['semantic_score'] / $maxSem) : 0.0;
            if ($row['lexical_score'] === null) {
                $merged[$id]['score'] = $sem;
            } elseif ($row['semantic_score'] === null) {
                $merged[$id]['score'] = $lex;
            } else {
                $merged[$id]['score'] = ($lexW * $lex) + ($semW * $sem);
            }
        }

        return $merged;
    }
}
