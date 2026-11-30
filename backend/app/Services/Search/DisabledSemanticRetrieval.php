<?php

namespace App\Services\Search;

/**
 * Backward-compatible facade used by AI-2B tests and SQL index.
 * Delegates to {@see SemanticCandidateRetriever} when semantic_enabled is on.
 */
class DisabledSemanticRetrieval
{
    public function __construct(
        private readonly SemanticCandidateRetriever $semantic,
    ) {}

    public function available(): bool
    {
        return $this->semantic->available();
    }

    /**
     * @return list<array{product_id: int, score: float}>
     */
    public function search(string $query, int $limit = 20): array
    {
        return $this->semantic->search($query, $limit);
    }
}
