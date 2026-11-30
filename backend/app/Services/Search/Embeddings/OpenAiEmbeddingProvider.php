<?php

namespace App\Services\Search\Embeddings;

use App\Exceptions\DomainException;
use App\Services\Ai\Providers\OpenAiHttpClient;

/**
 * OpenAI embeddings adapter (AI-LIVE-1).
 * HTTP only when AI_LIVE_CALLS_AUTHORIZED + credentials; otherwise refused.
 */
class OpenAiEmbeddingProvider implements EmbeddingProvider
{
    public function __construct(
        private readonly OpenAiHttpClient $http,
    ) {}

    public function name(): string
    {
        return 'openai';
    }

    public function model(): string
    {
        return (string) config('shopmind.ai.search.openai_embedding_model', 'text-embedding-3-small');
    }

    public function dimensions(): int
    {
        return max(16, min(3072, (int) config('shopmind.ai.search.embedding_dimensions', 64)));
    }

    public function available(): bool
    {
        return $this->http->credentialsReady() && $this->http->liveAuthorized();
    }

    public function embed(string $text): array
    {
        $text = trim($text);
        if ($text === '') {
            throw new DomainException('Embedding input text is empty.', 422, 'embedding_input_empty');
        }

        // Cap input to control cost; never send payment/card data (callers must not pass it).
        $text = mb_substr($text, 0, 8000);

        $response = $this->http->embeddings([
            'model' => $this->model(),
            'input' => $text,
            'dimensions' => $this->dimensions(),
        ]);

        $vector = $response['data'][0]['embedding'] ?? null;
        if (! is_array($vector) || $vector === []) {
            throw new DomainException('OpenAI embedding response was malformed.', 502, 'embedding_invalid_response');
        }

        $floats = [];
        foreach ($vector as $value) {
            if (! is_numeric($value)) {
                throw new DomainException('OpenAI embedding response was malformed.', 502, 'embedding_invalid_response');
            }
            $floats[] = (float) $value;
        }

        return $this->l2Normalize($floats);
    }

    /**
     * @param  list<float>  $vector
     * @return list<float>
     */
    private function l2Normalize(array $vector): array
    {
        $sum = 0.0;
        foreach ($vector as $v) {
            $sum += $v * $v;
        }
        $norm = sqrt($sum);
        if ($norm <= 0.0) {
            return $vector;
        }

        return array_map(static fn (float $v) => $v / $norm, $vector);
    }
}
