<?php

namespace App\Services\Search\Embeddings;

interface EmbeddingProvider
{
    public function name(): string;

    public function model(): string;

    public function dimensions(): int;

    public function available(): bool;

    /**
     * @return list<float> L2-normalized vector
     */
    public function embed(string $text): array;
}
