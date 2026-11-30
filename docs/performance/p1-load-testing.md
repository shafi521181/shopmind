# P1 load testing

## Development database

Counts are in `p1-baseline.md`. Orders: 1. Payment transactions: 0. No synthetic paid orders were inserted.

## Isolated catalog

Database `shopmind_p1_perf`. Schema from `php artisan migrate --database=perf`. Rows: one category, one brand, one warehouse, then products with one default variant, one primary image, and one inventory balance each.

| Size | List app time | List SQL | Count plan |
| ---: | ---: | ---: | --- |
| 1,000 | 37.53 ms | 16.17 ms | full scan, 11.09 ms |
| 10,000 | 55.07 ms | 22.97 ms | full scan, 17.70 ms |
| 50,000 before index | 79.24 ms | 49.17 ms | full scan, 44.63 ms |
| 50,000 after index | 73.62 ms | 28.58 ms | index lookup, 14.26 ms |

The page query stayed a 25-row limit. Scaling cost was the soft-delete count, which the new `(deleted_at, updated_at, id)` index covers. These CLI times are not HTTP times. Add the Apache bootstrap (warm HTTP p50 on the small database is about 30–70 ms) when estimating a full request. A 50,000-product page is still inside the 250 ms list target on this machine.

50,000 was feasible. Nothing larger was loaded.

## Concurrency

Product list, bearer auth, wall clock:

| N | artisan serve :8000 | Apache :8001 during the full after-benchmark |
| ---: | ---: | ---: |
| 1 | 296.81 ms, 200 | 63.70 ms, 200 |
| 5 | 1,267.31 ms, 200 | 151.13 ms, 200 |
| 10 | 2,636.15 ms, 200 | 163.99 ms, 200 |
| 20 | 4,840.71 ms, 200 | 267.58 ms, 12×200 and 8×401 |

The 20-wide Apache number is not a clean all-200 sample. Three later isolated bursts of 20 authenticated product requests returned 200 for every request (60 of 60). Those bursts were started from a new PHP process, so their shell time includes framework boot and is not an HTTP wall time. The table above is the comparable latency measurement.
