<?php

namespace App\Services\Search\Embeddings;

class EmbeddingProviderManager
{
    public function __construct(
        private readonly LocalDeterministicEmbeddingProvider $local,
        private readonly OpenAiEmbeddingProvider $openai,
    ) {}

    public function driver(): EmbeddingProvider
    {
        $name = (string) config('shopmind.ai.search.embedding_provider', 'local');

        return match ($name) {
            'openai' => $this->openai,
            default => $this->local,
        };
    }
}
