<?php

namespace App\Services\Ai;

use App\Models\AiSearchIntent;
use App\Models\AiSession;
use App\Models\Brand;
use App\Models\Category;
use App\Support\Money;

class IntentExtractionService
{
    /**
     * Small shopping lexicon. This is keyword parsing, not general Bangla or English understanding.
     *
     * @var array<string, string>
     */
    private const LEXICON = [
        'শার্ট' => 'shirt',
        'shirts' => 'shirt',
        'শাড়ি' => 'saree',
        'শাড়ি' => 'saree',
        'sari' => 'saree',
        'ইলেকট্রনিক্স' => 'electronics',
        'কালো' => 'black',
        'সাদা' => 'white',
        'সবুজ' => 'green',
        'ব্যাটারি' => 'battery',
        'মোবাইল' => 'mobile',
        'ফোন' => 'mobile',
        'takar' => 'taka',
        'moddhe' => 'মধ্যে',
    ];

    /**
     * Map a shopping request to catalog filters. Unsupported paraphrases stay as plain keywords.
     *
     * @return array{intent: string, filters: array<string, mixed>, preferences: array<string, mixed>, budget_minor: ?int, locale: string, understood: bool, unsupported: list<string>}
     */
    public function extract(string $query, string $locale = 'en', ?AiSession $session = null): array
    {
        $extracted = $this->parse($query, $locale);

        AiSearchIntent::query()->create([
            'ai_session_id' => $session?->id,
            'raw_query' => mb_substr($query, 0, 500),
            'locale' => $extracted['locale'],
            'extracted' => $extracted,
            'mapped_filters' => $extracted['filters'],
            'source' => 'rules',
        ]);

        return $extracted;
    }

    /**
     * Same rules as extract(), without writing an AI intent row.
     *
     * @return array<string, mixed>
     */
    public function parse(string $query, string $locale = 'en'): array
    {
        $locale = in_array($locale, config('shopmind.ai.locales', ['en', 'bn']), true)
            ? $locale
            : config('shopmind.ai.default_locale', 'en');

        $normalized = $this->normalize($query);
        $lower = mb_strtolower($normalized);
        $intent = 'search';
        if (preg_match('/\b(compare|vs|versus|তুলনা)\b/u', $lower)) {
            $intent = 'compare';
        } elseif (preg_match('/\b(recommend|suggest|best|সাজেস্ট|সুপারিশ)\b/u', $lower)) {
            $intent = 'recommend';
        } elseif (preg_match('/\b(should i|advice|বাজেট|কিনব)\b/u', $lower)) {
            $intent = 'advise';
        } elseif (preg_match('/\b(support|refund|ticket|সহায়তা|রিফান্ড)\b/u', $lower)) {
            $intent = 'support_route';
        } elseif (preg_match('/\b(what is|does it|spec|স্পেক)\b/u', $lower)) {
            $intent = 'product_qa';
        }

        [$minPrice, $maxPrice] = $this->extractPriceRange($normalized);
        $category = $this->matchCategorySlug($normalized);
        $brand = $this->matchBrandSlug($normalized);
        $color = $this->extractColor($lower);
        $size = $this->extractSize($normalized);
        $onSale = (bool) preg_match('/\b(on sale|discount|অফার|ছাড়)\b/u', $lower);
        $available = (bool) preg_match('/\b(available|in stock|স্টকে)\b/u', $lower);

        $filters = array_filter([
            'q' => $this->searchTerms($normalized, $color, $size),
            'category' => $category,
            'brand' => $brand,
            'min_price' => $minPrice,
            'max_price' => $maxPrice,
            'on_sale' => $onSale ? true : null,
            'availability' => $available ? 'in_stock' : null,
            'variant_color' => $color,
            'variant_size' => $size,
        ], fn ($value) => $value !== null && $value !== '');

        $filters = $this->dropRedundantKeyword($filters, 'category', Category::query());
        $filters = $this->dropRedundantKeyword($filters, 'brand', Brand::query());

        $preferences = [
            'locale' => $locale,
            'prefer_featured' => (bool) preg_match('/\b(featured|popular|জনপ্রিয়)\b/u', $lower),
            'color' => $color,
            'size' => $size,
        ];

        $understood = $minPrice !== null || $maxPrice !== null || $category !== null || $brand !== null || $color !== null || $size !== null || $onSale || $available || ($filters['q'] ?? '') !== '';

        $extracted = [
            'intent' => $intent,
            'filters' => $filters,
            'preferences' => $preferences,
            'budget_minor' => $maxPrice,
            'locale' => $locale,
            'understood' => $understood,
            'unsupported' => $this->unsupportedNotes($lower),
        ];

        return $extracted;
    }

    public function normalize(string $query): string
    {
        $digits = ['০' => '0', '১' => '1', '২' => '2', '৩' => '3', '৪' => '4', '৫' => '5', '৬' => '6', '৭' => '7', '৮' => '8', '৯' => '9'];
        $text = strtr($query, $digits);
        $text = str_replace('৳', ' taka ', $text);
        foreach (self::LEXICON as $from => $to) {
            $text = preg_replace('/'.preg_quote($from, '/').'/u', ' '.$to.' ', $text) ?? $text;
        }

        return trim((string) preg_replace('/\s+/u', ' ', $text));
    }

    /**
     * @return array{0: ?int, 1: ?int}
     */
    private function extractPriceRange(string $query): array
    {
        if (preg_match('/(?:between|from)\s+([\d,]+)\s+(?:and|to)\s+([\d,]+)/iu', $query, $match)
            || preg_match('/([\d,]+)\s*(?:থেকে|to)\s*([\d,]+)\s*(?:bdt|taka|tk|টাকা)?/iu', $query, $match)) {
            $min = $this->amountToMinor($match[1], $query);
            $max = $this->amountToMinor($match[2], $query);
            if ($min > $max) {
                [$min, $max] = [$max, $min];
            }

            return [$min, $max];
        }

        if (preg_match('/(?:under|below|budget|max|within|বাজেট)\s*:?\s*(?:taka|tk|bdt|টাকা)?\s*([\d,]+)\s*k?/iu', $query, $match)
            || preg_match('/([\d,]+)\s*k?\s*(?:taka|tk|bdt|টাকা)\s*(?:র\s*)?(?:মধ্যে|under|below)/iu', $query, $match)) {
            return [null, $this->amountToMinor($match[1], $query)];
        }

        if (preg_match('/\b([\d,]{3,7})\s*(?:bdt|tk|taka|টাকা)\b/iu', $query, $match)) {
            return [null, $this->amountToMinor($match[1], $query)];
        }

        return [null, null];
    }

    private function amountToMinor(string $raw, string $query): int
    {
        $amount = (int) str_replace(',', '', $raw);
        if (preg_match('/\b'.preg_quote($raw, '/').'\s*k\b/iu', $query)) {
            $amount *= 1000;
        }

        return Money::toMinor($amount);
    }

    private function matchCategorySlug(string $query): ?string
    {
        return $this->matchNamedSlug(Category::query()->active(), $query);
    }

    private function matchBrandSlug(string $query): ?string
    {
        return $this->matchNamedSlug(Brand::query()->active(), $query);
    }

    private function matchNamedSlug(\Illuminate\Database\Eloquent\Builder $query, string $text): ?string
    {
        $words = $this->tokens($text);
        if ($words === []) {
            return null;
        }

        $rows = $query->where(function ($builder) use ($words) {
            foreach (array_slice($words, 0, 8) as $word) {
                $builder->orWhere('name', 'like', $word.'%')->orWhere('slug', 'like', $word.'%');
            }
        })->limit(15)->get(['slug', 'name']);

        $best = null;
        $bestLength = 0;
        foreach ($rows as $row) {
            $name = (string) $row->name;
            if (mb_stripos($text, $name) !== false && mb_strlen($name) > $bestLength) {
                $best = (string) $row->slug;
                $bestLength = mb_strlen($name);
            }
        }

        return $best;
    }

    /**
     * @param  array<string, mixed>  $filters
     * @param  \Illuminate\Database\Eloquent\Builder<\Illuminate\Database\Eloquent\Model>  $query
     * @return array<string, mixed>
     */
    private function dropRedundantKeyword(array $filters, string $key, \Illuminate\Database\Eloquent\Builder $query): array
    {
        if (empty($filters[$key]) || empty($filters['q'])) {
            return $filters;
        }

        $name = $query->where('slug', $filters[$key])->value('name');
        if (is_string($name) && strcasecmp((string) $filters['q'], $name) === 0) {
            unset($filters['q']);
        }

        return $filters;
    }

    private function extractColor(string $lower): ?string
    {
        if (preg_match('/\b(black|white|navy|red|blue|green)\b/u', $lower, $match)) {
            return $match[1];
        }

        return null;
    }

    private function extractSize(string $query): ?string
    {
        if (preg_match('/\b(?:size|সাইজ)\s*([xsml]{1,3}|\d{1,2})\b/iu', $query, $match)) {
            return strtoupper($match[1]);
        }

        return null;
    }

    private function searchTerms(string $query, ?string $color, ?string $size): string
    {
        $specs = [];
        $cleaned = preg_replace_callback(
            '/\d+(?:\.\d+)?(?:v|ah|wh|gb|tb|mah)\b/iu',
            function (array $match) use (&$specs): string {
                $key = 'specref'.chr(97 + count($specs));
                $specs[$key] = mb_strtolower($match[0], 'UTF-8');

                return ' '.$key.' ';
            },
            $query
        ) ?? $query;
        $cleaned = preg_replace('/\b(?:under|below|budget|between|from)\s+(?:taka|tk|bdt|টাকা\s*)?[\d,]+(?:\s+(?:and|to)\s+[\d,]+)?/iu', ' ', $cleaned) ?? $cleaned;
        $cleaned = preg_replace('/\b[\d,]+\s*(?:k|bdt|tk|taka|টাকার|টাকা)\b/iu', ' ', $cleaned) ?? $cleaned;
        $cleaned = preg_replace('/\b(?:taka|tk|bdt|টাকা)\s+[\d,]+\b/iu', ' ', $cleaned) ?? $cleaned;
        $cleaned = preg_replace(
            '/\b(under|below|budget|between|from|and|compare|vs|recommend|suggest|best|find|looking|for|show|me|a|an|the|with|any|products|product|available|sale|discount|size|do|you|have|on|in|stock|taka|tk|bdt|বাজেট|তুলনা|সাজেস্ট|খুঁজ|একটা|আমাকে|দেখাও|মধ্যে|টাকার|টাকা|কোনো|পণ্য)\b/iu',
            ' ',
            $cleaned
        ) ?? $cleaned;
        if ($color) {
            $cleaned = preg_replace('/\b'.preg_quote($color, '/').'\b/iu', ' ', $cleaned) ?? $cleaned;
        }
        if ($size) {
            $cleaned = preg_replace('/\b'.preg_quote($size, '/').'\b/iu', ' ', $cleaned) ?? $cleaned;
        }
        $cleaned = preg_replace('/আমাকে|দেখাও|মধ্যে|টাকার|টাকা|কোনো|একটা|পণ্য/u', ' ', $cleaned) ?? $cleaned;
        $cleaned = preg_replace('/[^\p{L}\p{N}\s]+/u', ' ', $cleaned) ?? $cleaned;
        $cleaned = trim((string) preg_replace('/\s+/u', ' ', $cleaned));
        if (preg_match_all('/[a-z]{3,}|\d{2,}/i', $cleaned, $latin) && $latin[0] !== []) {
            $cleaned = implode(' ', $latin[0]);
        }
        $cleaned = strtr($cleaned, $specs);

        return mb_substr($cleaned, 0, 200);
    }

    /**
     * @return list<string>
     */
    private function tokens(string $text): array
    {
        preg_match_all('/[\p{L}\p{N}]{4,}/u', mb_strtolower($text), $matches);
        $tokens = array_values(array_unique($matches[0] ?? []));

        return array_values(array_filter($tokens, fn (string $token) => ! in_array($token, [
            'show', 'find', 'under', 'with', 'from', 'this', 'that', 'have', 'your', 'what', 'between', 'products', 'product', 'available', 'shirt',
        ], true)));
    }

    /**
     * @return list<string>
     */
    private function unsupportedNotes(string $lower): array
    {
        $notes = [];
        if (preg_match('/\b(like the last one|cheaper than that|similar to my last order|best rated|5 star)\b/u', $lower)) {
            $notes[] = 'pronoun_or_rating_reference';
        }
        if (preg_match('/\b(photo|image|picture|visual)\b/u', $lower)) {
            $notes[] = 'visual_search';
        }

        return $notes;
    }
}
