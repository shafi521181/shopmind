<?php

namespace App\Services\Search\Vectors;

use App\Models\ProductEmbedding;

class DatabaseProductVectorStore implements ProductVectorStore
{
    public function upsert(int $productId, string $provider, string $model, string $contentHash, array $vector): ProductEmbedding
    {
        return ProductEmbedding::query()->updateOrCreate(
            ['product_id' => $productId],
            [
                'provider' => $provider,
                'model' => $model,
                'dimensions' => count($vector),
                'content_hash' => $contentHash,
                'vector' => array_values($vector),
                'embedded_at' => now(),
            ],
        );
    }

    public function delete(int $productId): void
    {
        ProductEmbedding::query()->where('product_id', $productId)->delete();
    }

    public function find(int $productId): ?ProductEmbedding
    {
        return ProductEmbedding::query()->where('product_id', $productId)->first();
    }

    public function allForProvider(string $provider, string $model): array
    {
        return ProductEmbedding::query()
            ->where('provider', $provider)
            ->where('model', $model)
            ->orderBy('product_id')
            ->get()
            ->all();
    }

    public function count(): int
    {
        return ProductEmbedding::query()->count();
    }
}
