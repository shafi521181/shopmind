# AI-2B test results

Laravel, after the Bangla price-token fix and the concierge subject fix:

| Suite | Result |
| --- | --- |
| `php artisan test` | 262 passed, 2712 assertions, 39.06s, exit 0 |
| AI-2B quality test | 3 passed, including the 80-product / 60-query measurement |
| AI-2A search index test | passed inside the same suite |
| CAT-1 isolated acceptance | passed after `টাকার` price numbers were removed from the keyword string |
| AI-1E isolated acceptance | passed on the targeted rerun before the full suite |

An earlier full run failed one test: the Bangla sentence `আমাকে ৫০০০ টাকার মধ্যে পণ্য দেখাও।` left the digits `5000` in the keyword string, so the shirt was missed. That is fixed. The suite above includes the fix.

Storefront, source unchanged:

| Check | Result |
| --- | --- |
| `tsc --noEmit` | passed |
| ESLint | 0 errors, 3 existing warnings |
| Vitest | 35 files, 132 tests passed |

Storefront production build: `next build` exit 0, compiled in 12.1s, then lint and type check inside the build. Port 3000 was freed only for that build and the dev server was started again.

Admin, source unchanged. A first Vitest run, while Laravel and the storefront suite were also running, timed out 2 tests and did not build. The solo rerun passed: `tsc` clean, ESLint 0 errors and 2 existing warnings, Vitest 33 files and 129 tests, `vite build` exit 0 in 883 ms.

Metrics printed by the quality test during the passing suite:

```text
products=80 queries=60
p5=0.756 r10=0.884 mrr=0.964 ndcg=0.969
typo_mrr=1.000 baseline_p5=0.691 baseline_mrr=0.800 baseline_typo_mrr=0.333
bn_mrr=0.875 banglish_mrr=1.000 en_mrr=0.969
zero=0.083 unsafe=0 filter_violations=0
p50=12.18 p95=26.10 queries_sql=19
```

The 80 rows include 2 unpublished products. They are SQLite fixtures, not shared MySQL.
