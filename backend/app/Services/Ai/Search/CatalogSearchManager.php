<?php

namespace App\Services\Ai\Search;

use App\Services\Ai\Contracts\CatalogSearchIndex;
use App\Services\Search\DisabledSemanticRetrieval;

class CatalogSearchManager
{
    public function __construct(
        private readonly MeilisearchCatalogSearchIndex $meili,
        private readonly SqlCatalogSearchIndex $sql,
        private readonly DisabledSemanticRetrieval $semantic,
    ) {}

    /**
     * Prefer Meilisearch when available; always fall back to SQL.
     *
     * @param  array<string, mixed>  $filters
     * @return array{hits: list<array{product_id: int, score: float, source: string}>, driver: string, used_fallback: bool}
     */
    public function search(array $filters): array
    {
        if ($this->meili->isAvailable()) {
            $hits = $this->meili->search($filters);
            if ($hits !== []) {
                return $this->described($hits, $this->meili->driver(), false);
            }

            return $this->described($this->sql->search($filters), $this->sql->driver(), true);
        }

        return $this->described($this->sql->search($filters), $this->sql->driver(), false);
    }

    public function fallback(): CatalogSearchIndex
    {
        return $this->sql;
    }

    /**
     * @param  list<array{product_id: int, score: float, source: string}>  $hits
     * @return array{hits: list<array{product_id: int, score: float, source: string}>, driver: string, used_fallback: bool, retrieval_mode: string}
     */
    private function described(array $hits, string $driver, bool $usedFallback): array
    {
        $mode = (string) config('shopmind.ai.search.mode', 'lexical_enhanced');
        if ($driver === $this->sql->driver() && isset($this->sql->lastRetrievalMode)) {
            $mode = $this->sql->lastRetrievalMode;
        }

        return [
            'hits' => $hits,
            'driver' => $driver,
            'used_fallback' => $usedFallback,
            'retrieval_mode' => $mode,
            'semantic_available' => $this->semantic->available(),
        ];
    }
}
