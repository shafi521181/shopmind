<?php

namespace App\Support;

/**
 * Validation for stored image references (paths or URLs) such as category images,
 * brand logos, OG images and article heroes: storage-relative paths, root-relative
 * paths or absolute http(s) URLs only. Blocks javascript:/data:/vbscript:,
 * protocol-relative URLs and whitespace/quote injection.
 */
final class ImageReferenceRules
{
    public const PATTERN = '/^(https?:\/\/[^\s<>"\'`]+|\/(?!\/)[^\s<>"\'`]*|(?![a-z][a-z0-9+.-]*:)[^\/\s<>"\'`][^\s<>"\'`]*)$/i';

    /**
     * @return list<string>
     */
    public static function rules(int $max = 512): array
    {
        return ['nullable', 'string', 'max:'.$max, 'regex:'.self::PATTERN];
    }

    public static function isValid(?string $value): bool
    {
        if ($value === null || $value === '') {
            return true;
        }

        return mb_strlen($value) <= 2048 && preg_match(self::PATTERN, $value) === 1;
    }
}
