<?php

namespace App\Services\Ai\Search;

use App\Services\Ai\Contracts\CatalogSearchIndex;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * Meilisearch HTTP client. Hits are IDs only — prices/stock come from MySQL grounding.
 */
class MeilisearchCatalogSearchIndex implements CatalogSearchIndex
{
    public function driver(): string
    {
        return 'meilisearch';
    }

    public function isAvailable(): bool
    {
        if (! config('shopmind.ai.meilisearch.enabled')) {
            return false;
        }

        return filled(config('shopmind.ai.meilisearch.host'));
    }

    public function search(array $filters): array
    {
        if (! $this->isAvailable()) {
            return [];
        }

        $host = rtrim((string) config('shopmind.ai.meilisearch.host'), '/');
        $index = (string) config('shopmind.ai.meilisearch.index', 'products');
        $key = config('shopmind.ai.meilisearch.key');
        $timeout = (int) config('shopmind.ai.meilisearch.timeout_seconds', 5);
        $limit = min(max((int) ($filters['limit'] ?? 8), 1), 20);

        $filterParts = [];
        if (! empty($filters['category'])) {
            $filterParts[] = 'category_slug = "'.addslashes((string) $filters['category']).'"';
        }
        if (! empty($filters['brand'])) {
            $filterParts[] = 'brand_slug = "'.addslashes((string) $filters['brand']).'"';
        }
        if (isset($filters['min_price'])) {
            $filterParts[] = 'price_amount_minor >= '.(int) $filters['min_price'];
        }
        if (isset($filters['max_price'])) {
            $filterParts[] = 'price_amount_minor <= '.(int) $filters['max_price'];
        }

        $payload = [
            'q' => (string) ($filters['q'] ?? ''),
            'limit' => $limit,
        ];
        if ($filterParts !== []) {
            $payload['filter'] = implode(' AND ', $filterParts);
        }

        try {
            $request = Http::timeout($timeout)->acceptJson();
            if (filled($key)) {
                $request = $request->withToken((string) $key);
            }

            $response = $request->post("{$host}/indexes/{$index}/search", $payload);
            if (! $response->successful()) {
                Log::warning('meilisearch_search_failed', ['status' => $response->status()]);

                return [];
            }

            $hits = [];
            foreach ($response->json('hits', []) as $hit) {
                $id = (int) ($hit['id'] ?? $hit['product_id'] ?? 0);
                if ($id < 1) {
                    continue;
                }
                $hits[] = [
                    'product_id' => $id,
                    'score' => (float) ($hit['_rankingScore'] ?? $hit['score'] ?? 0.5),
                    'source' => 'meilisearch',
                ];
            }

            return $hits;
        } catch (\Throwable $e) {
            Log::warning('meilisearch_search_exception', ['message' => $e->getMessage()]);

            return [];
        }
    }
}
