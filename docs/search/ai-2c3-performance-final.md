# AI-2C.3 performance sanity check

These figures are from one sequential PHPUnit search run on SQLite in memory. They are not a production MySQL benchmark and they are not comparable to the earlier uncontended 9-product suggestion sample (p50 27.54 ms) without that difference.

| Measurement | Dataset | p50 or latency | p95 | Errors | SQL |
| --- | --- | --- | --- | --- | --- |
| Suggestion generation (`AI2C2_PERF`) | 9 products | 63.78 ms | 96.82 ms | 0 | 8 |
| Catalog lexical search (`AI2C1_PERF`) | 28 products | 51.49 ms | 128.03 ms | 0 | cap 200 |
| Lexical quality (`AI2B_METRICS`) | 80 products, 60 queries | 95.75 ms | 174.39 ms | 0 unsafe, 0 filter violations | 19 |
| Candidate window (`AI2C3_CAP`) | 50 / 200 / 250 name matches | 38.69 / 49.02 / 73.13 ms | not sampled | 0 | 12 each |

Typing cancellation is covered by the storefront unit test "ignores a stale suggestion response", which passed in the 142-test Vitest run. This checkpoint did not add a new browser network-count benchmark.

No index migration was added. No candidate-cap change was made.
