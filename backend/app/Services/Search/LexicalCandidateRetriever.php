<?php

namespace App\Services\Search;

use App\Models\ProductSearchDocument;
use Illuminate\Database\Eloquent\Builder;

class LexicalCandidateRetriever
{
    public function __construct(
        private readonly SearchTextNormalizer $normalizer,
        private readonly SearchSynonymDictionary $synonyms,
        private readonly SearchTypoCorrector $typos,
    ) {}

    /**
     * @return array{hits: list<array{product_id: int, score: float, source: string}>, mode: string, synonym: bool, typo: bool}
     */
    public function search(string $query, int $limit = 50): array
    {
        $mode = (string) config('shopmind.ai.search.mode', 'lexical_enhanced');
        $original = $this->normalizer->normalize($query, 200);
        if ($original === '') {
            return ['hits' => [], 'mode' => $mode, 'synonym' => false, 'typo' => false];
        }

        if ($mode !== 'lexical_enhanced') {
            return [
                'hits' => $this->scoreIds($this->phraseIds($original, $limit), $original, [], false, false),
                'mode' => 'lexical',
                'synonym' => false,
                'typo' => false,
            ];
        }

        $plan = $this->plan($original);
        $ids = $this->phraseIds($original, $limit);
        if ($plan['synonym'] || $plan['typo']) {
            $ids = array_values(array_unique([...$ids, ...$this->phraseIds($plan['phrase'], $limit)]));
        }
        if ($plan['expand']) {
            $ids = array_values(array_unique([...$ids, ...$this->tokenIds($plan['tokens'], $limit)]));
        }

        $hits = $this->scoreIds($ids, $original, $plan['tokens'], $plan['synonym'], $plan['typo']);
        usort($hits, function (array $left, array $right): int {
            $score = $right['score'] <=> $left['score'];

            return $score !== 0 ? $score : $left['product_id'] <=> $right['product_id'];
        });

        return [
            'hits' => array_slice($hits, 0, $limit),
            'mode' => 'lexical_enhanced',
            'synonym' => $plan['synonym'],
            'typo' => $plan['typo'],
        ];
    }

    /**
     * @return array{phrase: string, tokens: list<array{token: string, forms: list<string>}>, synonym: bool, typo: bool, expand: bool}
     */
    private function plan(string $original): array
    {
        $synonym = false;
        $typo = false;
        $tokens = [];
        foreach ($this->normalizer->tokens($original) as $token) {
            if (count($tokens) >= 6) {
                break;
            }
            if (preg_match('/\d/u', $token)) {
                $tokens[] = ['token' => $token, 'forms' => [$token]];

                continue;
            }
            $canonical = $this->synonyms->canonical($token);
            if ($canonical !== $token) {
                $synonym = true;
                $tokens[] = ['token' => $canonical, 'forms' => $this->synonyms->forms($token)];

                continue;
            }
            $corrected = $this->typos->correct($token);
            if ($corrected !== null) {
                $typo = true;
                $tokens[] = ['token' => $corrected, 'forms' => $this->synonyms->forms($corrected)];

                continue;
            }
            $tokens[] = ['token' => $token, 'forms' => [$token]];
        }

        $phrase = implode(' ', array_map(fn (array $token) => $token['token'], $tokens));
        $distinct = array_values(array_unique(array_map(fn (array $token) => $token['token'], $tokens)));

        return [
            'phrase' => $phrase,
            'tokens' => array_slice($tokens, 0, 6),
            'synonym' => $synonym,
            'typo' => $typo,
            'expand' => $synonym || $typo || count($distinct) >= 2,
        ];
    }

    /**
     * @return list<int>
     */
    private function phraseIds(string $phrase, int $limit): array
    {
        if ($phrase === '') {
            return [];
        }

        return $this->pluck(ProductSearchDocument::query()->where('searchable_text', 'like', $this->like($phrase)), $limit);
    }

    /**
     * @param  list<array{token: string, forms: list<string>}>  $tokens
     * @return list<int>
     */
    private function tokenIds(array $tokens, int $limit): array
    {
        if ($tokens === []) {
            return [];
        }

        $query = ProductSearchDocument::query();
        foreach ($tokens as $token) {
            $forms = array_slice(array_values(array_unique($token['forms'])), 0, 6);
            $query->where(function (Builder $builder) use ($forms) {
                foreach ($forms as $form) {
                    $builder->orWhere('searchable_text', 'like', $this->like($form));
                }
            });
        }

        return $this->pluck($query, $limit);
    }

    /**
     * @return list<int>
     */
    private function pluck(Builder $query, int $limit): array
    {
        return $query->orderBy('product_id')->limit(max(1, $limit))->pluck('product_id')->map(fn ($id) => (int) $id)->all();
    }

    /**
     * @param  list<int>  $ids
     * @param  list<array{token: string, forms: list<string>}>  $tokens
     * @return list<array{product_id: int, score: float, source: string}>
     */
    private function scoreIds(array $ids, string $original, array $tokens, bool $synonym, bool $typo): array
    {
        if ($ids === []) {
            return [];
        }

        $documents = ProductSearchDocument::query()->whereIn('product_id', $ids)->get();
        $hits = [];
        foreach ($documents as $document) {
            $text = (string) $document->searchable_text;
            $title = (string) $document->normalized_title;
            $score = 10;
            if ($original !== '' && str_contains($text, $original)) {
                $score += 300;
            }
            if ($original !== '' && str_contains($title, $original)) {
                $score += 200;
            }
            foreach ($tokens as $token) {
                if (preg_match('/\d/u', $token['token']) && str_contains($text, $token['token'])) {
                    $score += 80;
                }
            }
            if ($synonym) {
                $score += 40;
            }
            if ($typo) {
                $score += 20;
            }
            $hits[] = [
                'product_id' => (int) $document->product_id,
                'score' => (float) $score,
                'source' => 'product_search_documents',
            ];
        }

        return $hits;
    }

    private function like(string $value): string
    {
        return '%'.addcslashes($value, '%_\\').'%';
    }
}
