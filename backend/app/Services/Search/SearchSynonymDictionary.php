<?php

namespace App\Services\Search;

/**
 * Exact shopping synonyms only. Related or broader terms are intentionally absent.
 */
class SearchSynonymDictionary
{
    /**
     * @var list<list<string>>
     */
    private const GROUPS = [
        ['saree', 'sari', 'শাড়ি', 'শাড়ি'],
        ['shirt', 'শার্ট'],
        ['mobile', 'smartphone', 'মোবাইল', 'ফোন'],
        ['battery', 'ব্যাটারি'],
        ['green', 'সবুজ'],
        ['black', 'কালো'],
        ['white', 'সাদা'],
        ['samsung'],
    ];

    /**
     * @return list<string>
     */
    public function canonicals(): array
    {
        return array_map(fn (array $group) => $group[0], self::GROUPS);
    }

    public function canonical(string $token): string
    {
        foreach (self::GROUPS as $group) {
            if (in_array($token, $group, true)) {
                return $group[0];
            }
        }

        return $token;
    }

    /**
     * @return list<string>
     */
    public function forms(string $token): array
    {
        foreach (self::GROUPS as $group) {
            if (in_array($token, $group, true)) {
                return array_slice($group, 0, 6);
            }
        }

        return [$token];
    }

    /**
     * Dictionary forms that extend a typed prefix. Labels are the stored form, not a generated phrase.
     *
     * @return list<array{label: string, q: string}>
     */
    public function completions(string $prefix, int $limit = 4): array
    {
        $prefix = mb_strtolower(trim($prefix));
        if (mb_strlen($prefix) < 2) {
            return [];
        }

        $found = [];
        foreach (self::GROUPS as $group) {
            foreach ($group as $form) {
                $lower = mb_strtolower($form);
                if ($lower !== $prefix && str_starts_with($lower, $prefix)) {
                    $found[$form] = ['label' => $form, 'q' => $form];
                    break;
                }
            }
            if (count($found) >= $limit) {
                break;
            }
        }

        return array_values($found);
    }
}
