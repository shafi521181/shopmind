<?php

namespace App\Support;

use DOMDocument;
use DOMElement;
use DOMNode;

/**
 * Allowlist sanitizer for merchant-authored rich text (product descriptions).
 * Unknown elements are unwrapped (text kept); executable/embed elements are dropped
 * with their content; every attribute outside the allowlist is removed.
 */
final class RichTextSanitizer
{
    /** @var array<string, list<string>> */
    private const ALLOWED = [
        'p' => [], 'br' => [], 'hr' => [], 'span' => [], 'div' => [],
        'strong' => [], 'b' => [], 'em' => [], 'i' => [], 'u' => [], 's' => [], 'sub' => [], 'sup' => [],
        'h2' => [], 'h3' => [], 'h4' => [],
        'ul' => [], 'ol' => [], 'li' => [],
        'blockquote' => [], 'code' => [], 'pre' => [],
        'a' => ['href', 'title', 'target', 'rel'],
        'img' => ['src', 'alt', 'title', 'width', 'height'],
        'figure' => [], 'figcaption' => [],
        'table' => [], 'thead' => [], 'tbody' => [], 'tfoot' => [], 'tr' => [],
        'th' => ['colspan', 'rowspan', 'scope'], 'td' => ['colspan', 'rowspan'],
    ];

    private const DROP_WITH_CONTENT = [
        'script', 'style', 'iframe', 'object', 'embed', 'link', 'meta', 'base',
        'form', 'input', 'button', 'textarea', 'select', 'option', 'svg', 'math',
        'template', 'noscript', 'frame', 'frameset', 'applet', 'audio', 'video', 'source',
    ];

    public static function sanitize(?string $html): ?string
    {
        if ($html === null) {
            return null;
        }
        $html = trim($html);
        if ($html === '') {
            return '';
        }

        $doc = new DOMDocument('1.0', 'UTF-8');
        $previous = libxml_use_internal_errors(true);
        $doc->loadHTML(
            '<?xml encoding="UTF-8"?><!DOCTYPE html><html><body><div id="__rt_root">'.$html.'</div></body></html>',
            LIBXML_NONET | LIBXML_NOERROR | LIBXML_NOWARNING,
        );
        libxml_clear_errors();
        libxml_use_internal_errors($previous);

        $root = $doc->getElementById('__rt_root');
        if (! $root instanceof DOMElement) {
            return '';
        }

        self::cleanChildren($root);

        $out = '';
        foreach (iterator_to_array($root->childNodes) as $child) {
            $out .= $doc->saveHTML($child);
        }

        return trim($out);
    }

    private static function cleanChildren(DOMNode $node): void
    {
        foreach (iterator_to_array($node->childNodes) as $child) {
            if ($child->nodeType === XML_COMMENT_NODE || $child->nodeType === XML_PI_NODE || $child->nodeType === XML_CDATA_SECTION_NODE) {
                $node->removeChild($child);

                continue;
            }
            if (! $child instanceof DOMElement) {
                continue;
            }

            $tag = strtolower($child->tagName);
            if (in_array($tag, self::DROP_WITH_CONTENT, true)) {
                $node->removeChild($child);

                continue;
            }

            self::cleanChildren($child);

            if (! array_key_exists($tag, self::ALLOWED)) {
                while ($child->firstChild) {
                    $node->insertBefore($child->firstChild, $child);
                }
                $node->removeChild($child);

                continue;
            }

            self::cleanAttributes($child, self::ALLOWED[$tag]);
        }
    }

    /**
     * @param  list<string>  $allowed
     */
    private static function cleanAttributes(DOMElement $el, array $allowed): void
    {
        foreach (iterator_to_array($el->attributes) as $attr) {
            $name = strtolower($attr->nodeName);
            if (! in_array($name, $allowed, true)) {
                $el->removeAttribute($attr->nodeName);

                continue;
            }

            $value = trim($attr->nodeValue ?? '');
            if ($name === 'href' && ! self::isSafeUrl($value, ['http', 'https', 'mailto', 'tel'])) {
                $el->removeAttribute($attr->nodeName);
            } elseif ($name === 'src' && ! self::isSafeUrl($value, ['http', 'https'])) {
                $el->removeAttribute($attr->nodeName);
            } elseif (in_array($name, ['width', 'height', 'colspan', 'rowspan'], true) && ! ctype_digit($value)) {
                $el->removeAttribute($attr->nodeName);
            }
        }

        if (strtolower($el->tagName) === 'a') {
            if ($el->hasAttribute('target')) {
                $el->setAttribute('target', '_blank');
                $el->setAttribute('rel', 'noopener noreferrer');
            } elseif ($el->hasAttribute('rel')) {
                $el->setAttribute('rel', 'noopener noreferrer');
            }
        }

        if (strtolower($el->tagName) === 'img' && ! $el->hasAttribute('src')) {
            $el->parentNode?->removeChild($el);
        }
    }

    /**
     * @param  list<string>  $schemes
     */
    private static function isSafeUrl(string $url, array $schemes): bool
    {
        if ($url === '') {
            return false;
        }
        // Strip control chars/whitespace browsers ignore when resolving schemes (e.g. "java\tscript:").
        $normalized = strtolower((string) preg_replace('/[\x00-\x20]+/', '', $url));
        if (str_starts_with($normalized, '/') && ! str_starts_with($normalized, '//')) {
            return true;
        }
        if (str_starts_with($normalized, '#')) {
            return true;
        }
        $scheme = parse_url($normalized, PHP_URL_SCHEME);
        if (! is_string($scheme)) {
            return false;
        }

        return in_array($scheme, $schemes, true);
    }
}
