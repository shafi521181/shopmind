<?php

namespace App\Services\Ai\Contracts;

/**
 * Indexed retrieval. Hits must be re-validated against MySQL catalog authority.
 */
interface CatalogSearchIndex
{
    public function driver(): string;

    public function isAvailable(): bool;

    /**
     * @param  array{
     *   q?: string,
     *   category?: string,
     *   brand?: string,
     *   min_price?: int,
     *   max_price?: int,
     *   limit?: int
     * }  $filters
     * @return list<array{product_id: int, score: float, source: string}>
     */
    public function search(array $filters): array;
}
