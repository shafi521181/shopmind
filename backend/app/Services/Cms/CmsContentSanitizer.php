<?php

namespace App\Services\Cms;

/**
 * Sanitizes CMS rich text and links before persistence.
 * Strips executable HTML, event handlers, and unsafe URI schemes.
 */
final class CmsContentSanitizer
{
    public static function sanitizeHtml(?string $html): ?string
    {
        if ($html === null) {
            return null;
        }

        $clean = preg_replace('/<(script|iframe|object|embed|style|link|meta)\b[^>]*>.*?<\/\1>/is', '', $html) ?? $html;
        $clean = preg_replace('/<(script|iframe|object|embed|style|link|meta)\b[^>]*\/?>/is', '', $clean) ?? $clean;
        $clean = preg_replace('/\son[a-z]+\s*=\s*("[^"]*"|\'[^\']*\'|[^\s>]+)/i', '', $clean) ?? $clean;
        $clean = preg_replace('/(href|src)\s*=\s*(["\'])\s*(?:javascript|vbscript|data):.*?\2/i', '$1=$2#$2', $clean) ?? $clean;

        return $clean;
    }

    public static function sanitizeUrl(?string $url): ?string
    {
        if ($url === null) {
            return null;
        }

        $trimmed = trim($url);
        if ($trimmed === '') {
            return null;
        }

        if (str_starts_with($trimmed, '/') || str_starts_with($trimmed, '#')) {
            return $trimmed;
        }

        $lower = strtolower($trimmed);
        foreach (['http://', 'https://', 'mailto:', 'tel:'] as $prefix) {
            if (str_starts_with($lower, $prefix)) {
                return $trimmed;
            }
        }

        return '#';
    }

    /**
     * @param  array<string, mixed>  $content
     * @return array<string, mixed>
     */
    public static function sanitizeSectionContent(array $content): array
    {
        $walk = function (mixed $node, ?string $key = null) use (&$walk): mixed {
            if (is_array($node)) {
                $out = [];
                foreach ($node as $k => $v) {
                    $out[$k] = $walk($v, is_string($k) ? $k : null);
                }

                return $out;
            }

            if (! is_string($node)) {
                return $node;
            }

            if ($key !== null && in_array($key, ['href', 'url', 'link_value', 'imageUrl', 'videoUrl'], true)) {
                return self::sanitizeUrl($node) ?? '';
            }

            if ($key !== null && in_array($key, ['body', 'html', 'content', 'answer'], true)) {
                return self::sanitizeHtml($node);
            }

            return $node;
        };

        /** @var array<string, mixed> $result */
        $result = $walk($content);

        return $result;
    }
}
