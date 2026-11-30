<?php

namespace App\Services\Search\Visual;

interface ImageFeatureExtractor
{
    public function name(): string;

    public function model(): string;

    public function dimensions(): int;

    public function available(): bool;

    /**
     * @return list<float>
     */
    public function extractFromPath(string $absolutePath): array;

    /**
     * @return list<float>
     */
    public function extractFromBinary(string $binary): array;
}
