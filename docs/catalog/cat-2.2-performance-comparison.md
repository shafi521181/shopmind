# CAT-2.2 before and after

Same machine, same file shape, same isolated database name, one run each. After timings were taken before the later resume-counter restore. That restore reads counters already loaded with the job and does not change the per-row query path measured here.

Execute change is `(before - after) / before`.

| Rows | Execute before ms | Execute after ms | Change |
| --- | ---: | ---: | ---: |
| 50 | 18974.54 | 8432.06 | -55.6% |
| 200 | 80094.31 | 34393.88 | -57.1% |
| 500 | 294319.42 | 119582.19 | -59.4% |
| 1000 | 757366.92 | 404519.33 | -46.6% |

50-row queries fell from 3942 to 1694 (-57.0%). Peak bytes fell from 14680064 to 10485760 on 50 rows, 20971520 to 18874368 on 200, 33554432 to 27262976 on 500, and 56623104 to 46137344 on 1000.

| Rows | Preview before ms | Preview after ms | Export before ms | Export after ms |
| --- | ---: | ---: | ---: | ---: |
| 50 | 183.24 | 118.72 | 70.96 | 50.45 |
| 200 | 596.14 | 691.51 | 135.17 | 73.23 |
| 500 | 1332.16 | 805.37 | 398.79 | 458.74 |
| 1000 | 2915.89 | 3308.90 | 1157.34 | 921.02 |

Preview and export were not the optimization target. Their one-sample times moved in both directions and stay under 4 seconds.

After the change, every size still completed with failed 0, worker exit 0, and the same cumulative product and variant totals: 50/75, 250/375, 750/1125, and 1750/2625.

The execute reduction is material. A 1000-row import still takes 404.5 seconds. That is not an operational import rate.
