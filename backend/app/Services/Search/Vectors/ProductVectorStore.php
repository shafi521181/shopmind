<?php

namespace App\Services\Search\Vectors;

use App\Models\ProductEmbedding;

interface ProductVectorStore
{
    /**
     * @param  list<float>  $vector
     */
    public function upsert(int $productId, string $provider, string $model, string $contentHash, array $vector): ProductEmbedding;

    public function delete(int $productId): void;

    public function find(int $productId): ?ProductEmbedding;

    /**
     * @return list<ProductEmbedding>
     */
    public function allForProvider(string $provider, string $model): array;

    public function count(): int;
}
