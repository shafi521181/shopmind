<?php

namespace App\Services\Search;

/**
 * Binary relevance metrics. Labels must be supplied by the caller.
 */
class SearchEvaluationService
{
    /**
     * @param  list<int>  $rankedIds
     * @param  list<int>  $relevantIds
     */
    public function precisionAt(array $rankedIds, array $relevantIds, int $k): float
    {
        $top = array_slice($rankedIds, 0, $k);
        if ($k === 0) {
            return 0.0;
        }
        $hits = count(array_intersect($top, $relevantIds));

        return $hits / $k;
    }

    /**
     * @param  list<int>  $rankedIds
     * @param  list<int>  $relevantIds
     */
    public function recallAt(array $rankedIds, array $relevantIds, int $k): float
    {
        if ($relevantIds === []) {
            return 0.0;
        }
        $top = array_slice($rankedIds, 0, $k);

        return count(array_intersect($top, $relevantIds)) / count($relevantIds);
    }

    /**
     * @param  list<int>  $rankedIds
     * @param  list<int>  $relevantIds
     */
    public function mrrAt(array $rankedIds, array $relevantIds, int $k): float
    {
        $relevant = array_flip($relevantIds);
        foreach (array_slice($rankedIds, 0, $k) as $index => $id) {
            if (isset($relevant[$id])) {
                return 1 / ($index + 1);
            }
        }

        return 0.0;
    }

    /**
     * @param  list<int>  $rankedIds
     * @param  list<int>  $relevantIds
     */
    public function ndcgAt(array $rankedIds, array $relevantIds, int $k): float
    {
        $relevant = array_flip($relevantIds);
        $dcg = 0.0;
        foreach (array_slice($rankedIds, 0, $k) as $index => $id) {
            if (isset($relevant[$id])) {
                $dcg += 1 / log($index + 2, 2);
            }
        }
        $idealCount = min($k, count($relevantIds));
        $idcg = 0.0;
        for ($index = 0; $index < $idealCount; $index++) {
            $idcg += 1 / log($index + 2, 2);
        }

        return $idcg == 0.0 ? 0.0 : $dcg / $idcg;
    }
}
