<?php

namespace App\Services\Search\Visual;

use App\Models\ProductImageFeature;

class DatabaseProductImageFeatureStore
{
    /**
     * @param  list<float>  $vector
     */
    public function upsert(
        int $productId,
        ?int $mediaId,
        string $provider,
        string $model,
        string $contentHash,
        array $vector,
    ): ProductImageFeature {
        return ProductImageFeature::query()->updateOrCreate(
            [
                'product_id' => $productId,
                'provider' => $provider,
                'model' => $model,
            ],
            [
                'product_media_id' => $mediaId,
                'dimensions' => count($vector),
                'content_hash' => $contentHash,
                'vector' => array_values($vector),
                'indexed_at' => now(),
            ],
        );
    }

    public function deleteForProduct(int $productId): void
    {
        ProductImageFeature::query()->where('product_id', $productId)->delete();
    }

    /**
     * @return list<ProductImageFeature>
     */
    public function allForProvider(string $provider, string $model): array
    {
        return ProductImageFeature::query()
            ->where('provider', $provider)
            ->where('model', $model)
            ->orderBy('product_id')
            ->get()
            ->all();
    }

    public function count(): int
    {
        return ProductImageFeature::query()->count();
    }
}
