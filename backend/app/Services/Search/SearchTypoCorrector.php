<?php

namespace App\Services\Search;

/**
 * One-edit corrections against synonym canonicals. Ambiguous corrections are refused.
 */
class SearchTypoCorrector
{
    public function __construct(private readonly SearchSynonymDictionary $dictionary) {}

    public function correct(string $token): ?string
    {
        if (! preg_match('/^[a-z]{4,12}$/', $token)) {
            return null;
        }
        if ($this->dictionary->canonical($token) !== $token) {
            return null;
        }

        $maxDistance = strlen($token) >= 6 ? 2 : 1;
        $hits = [];
        foreach ($this->dictionary->canonicals() as $canonical) {
            if (! preg_match('/^[a-z]{4,12}$/', $canonical)) {
                continue;
            }
            if (abs(strlen($canonical) - strlen($token)) > $maxDistance) {
                continue;
            }
            $distance = levenshtein($token, $canonical);
            if ($canonical !== $token && $distance >= 1 && $distance <= $maxDistance) {
                $hits[] = $canonical;
            }
        }

        return count($hits) === 1 ? $hits[0] : null;
    }
}
