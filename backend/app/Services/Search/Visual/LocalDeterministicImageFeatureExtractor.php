<?php

namespace App\Services\Search\Visual;

use App\Exceptions\DomainException;

/**
 * Offline deterministic visual features for tests/local search.
 * Uses a tiny color histogram + edge energy grid — NOT a neural embedding model.
 * Never calls OpenAI or external vision APIs.
 */
class LocalDeterministicImageFeatureExtractor implements ImageFeatureExtractor
{
    public function name(): string
    {
        return 'local';
    }

    public function model(): string
    {
        return 'hist-edge-v1';
    }

    public function dimensions(): int
    {
        // 4^3 RGB bins (64) + 16 edge cells + 4 summary stats = 84, padded/truncated to config.
        return max(32, min(128, (int) config('shopmind.ai.visual_search.feature_dimensions', 84)));
    }

    public function available(): bool
    {
        return function_exists('imagecreatefromstring') && function_exists('imagecreatetruecolor');
    }

    public function extractFromPath(string $absolutePath): array
    {
        if ($absolutePath === '' || ! is_file($absolutePath)) {
            throw new DomainException('Image file is missing.', 422, 'invalid_image');
        }
        $binary = @file_get_contents($absolutePath);
        if ($binary === false || $binary === '') {
            throw new DomainException('Image file could not be read.', 422, 'invalid_image');
        }

        return $this->extractFromBinary($binary);
    }

    public function extractFromBinary(string $binary): array
    {
        if (! $this->available()) {
            throw new DomainException('Local image feature extractor requires PHP GD.', 503, 'visual_gd_unavailable');
        }

        $info = @getimagesizefromstring($binary);
        if (! is_array($info) || ($info[0] ?? 0) < 1 || ($info[1] ?? 0) < 1) {
            throw new DomainException('Unsupported or malformed image.', 422, 'invalid_image');
        }

        $image = @imagecreatefromstring($binary);
        if ($image === false) {
            throw new DomainException('Unsupported or malformed image.', 422, 'invalid_image');
        }

        try {
            $size = 32;
            $canvas = imagecreatetruecolor($size, $size);
            if ($canvas === false) {
                throw new DomainException('Could not allocate image canvas.', 500, 'visual_process_failed');
            }
            imagecopyresampled($canvas, $image, 0, 0, 0, 0, $size, $size, imagesx($image), imagesy($image));

            $hist = array_fill(0, 64, 0.0);
            $edges = array_fill(0, 16, 0.0);
            $sumR = $sumG = $sumB = 0.0;
            $pixels = $size * $size;

            for ($y = 0; $y < $size; $y++) {
                for ($x = 0; $x < $size; $x++) {
                    $rgb = imagecolorat($canvas, $x, $y);
                    $r = ($rgb >> 16) & 0xFF;
                    $g = ($rgb >> 8) & 0xFF;
                    $b = $rgb & 0xFF;
                    $sumR += $r;
                    $sumG += $g;
                    $sumB += $b;
                    $ri = min(3, intdiv($r, 64));
                    $gi = min(3, intdiv($g, 64));
                    $bi = min(3, intdiv($b, 64));
                    $hist[($ri * 16) + ($gi * 4) + $bi] += 1.0;

                    if ($x + 1 < $size) {
                        $n = imagecolorat($canvas, $x + 1, $y);
                        $dx = abs($r - (($n >> 16) & 0xFF)) + abs($g - (($n >> 8) & 0xFF)) + abs($b - ($n & 0xFF));
                        $cell = intdiv($y, 8) * 4 + intdiv($x, 8);
                        $edges[$cell] += $dx / 765.0;
                    }
                }
            }

            imagedestroy($canvas);

            for ($i = 0; $i < 64; $i++) {
                $hist[$i] /= $pixels;
            }
            $maxEdge = max(0.0001, ...$edges);
            for ($i = 0; $i < 16; $i++) {
                $edges[$i] /= $maxEdge;
            }

            $summary = [
                $sumR / ($pixels * 255),
                $sumG / ($pixels * 255),
                $sumB / ($pixels * 255),
                array_sum($edges) / 16.0,
            ];

            $vector = array_merge($hist, $edges, $summary);
            $dim = $this->dimensions();
            if (count($vector) < $dim) {
                $vector = array_pad($vector, $dim, 0.0);
            } elseif (count($vector) > $dim) {
                $vector = array_slice($vector, 0, $dim);
            }

            return $this->normalize($vector);
        } finally {
            imagedestroy($image);
        }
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
