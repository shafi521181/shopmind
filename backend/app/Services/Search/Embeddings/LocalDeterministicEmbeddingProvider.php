<?php

namespace App\Services\Search\Embeddings;

/**
 * Offline deterministic embeddings for tests and local hybrid search.
 * Not a neural model — expands a bounded synonym map then hashes tokens into a fixed vector.
 * Never calls OpenAI.
 */
class LocalDeterministicEmbeddingProvider implements EmbeddingProvider
{
    /** @var array<string, list<string>> */
    private const SYNONYMS = [
        'sofa' => ['couch', 'settee', 'divan'],
        'couch' => ['sofa', 'settee'],
        'laptop' => ['notebook', 'ultrabook', 'computer'],
        'notebook' => ['laptop', 'ultrabook'],
        'phone' => ['mobile', 'smartphone', 'cellphone'],
        'mobile' => ['phone', 'smartphone'],
        'sneakers' => ['trainers', 'running shoes', 'keds'],
        'trainers' => ['sneakers', 'running shoes'],
        'headphones' => ['earphones', 'headset', 'earbuds'],
        'earphones' => ['headphones', 'earbuds'],
        'saree' => ['sari', 'শাড়ি'],
        'sari' => ['saree'],
        'dress' => ['gown', 'frock'],
        'battery' => ['power bank', 'powerbank'],
    ];

    public function name(): string
    {
        return 'local';
    }

    public function model(): string
    {
        return 'hash-bag-v1';
    }

    public function dimensions(): int
    {
        return max(16, min(256, (int) config('shopmind.ai.search.embedding_dimensions', 64)));
    }

    public function available(): bool
    {
        return true;
    }

    public function embed(string $text): array
    {
        $dim = $this->dimensions();
        $vector = array_fill(0, $dim, 0.0);
        $tokens = $this->tokens($text);

        if ($tokens === []) {
            $vector[0] = 1.0;

            return $vector;
        }

        foreach ($tokens as $token) {
            $expanded = array_unique(array_merge([$token], self::SYNONYMS[$token] ?? []));
            foreach ($expanded as $term) {
                $bucket = $this->bucket($term, $dim);
                $sign = $this->sign($term);
                $weight = $term === $token ? 1.0 : 0.85;
                $vector[$bucket] += $sign * $weight;
                // Secondary hash reduces collisions for multi-token intent.
                $bucket2 = $this->bucket($term.'#2', $dim);
                $vector[$bucket2] += 0.35 * $sign * $weight;
            }
        }

        return $this->normalize($vector);
    }

    /**
     * @return list<string>
     */
    private function tokens(string $text): array
    {
        $normalized = mb_strtolower(trim(preg_replace('/\s+/u', ' ', $text) ?? ''));
        if ($normalized === '') {
            return [];
        }
        preg_match_all('/[\p{L}\p{N}]+/u', $normalized, $matches);
        $tokens = [];
        foreach ($matches[0] ?? [] as $token) {
            if (mb_strlen($token) < 2) {
                continue;
            }
            $tokens[] = $token;
        }

        return array_values(array_unique($tokens));
    }

    private function bucket(string $token, int $dim): int
    {
        return (int) (crc32($token) % $dim);
    }

    private function sign(string $token): float
    {
        return ((crc32('s:'.$token) & 1) === 1) ? 1.0 : -1.0;
    }

    /**
     * @param  list<float>  $vector
     * @return list<float>
     */
    private function normalize(array $vector): array
    {
        $sum = 0.0;
        foreach ($vector as $v) {
            $sum += $v * $v;
        }
        $norm = sqrt($sum);
        if ($norm < 1e-12) {
            $vector[0] = 1.0;

            return $vector;
        }

        return array_map(fn (float $v) => $v / $norm, $vector);
    }
}
