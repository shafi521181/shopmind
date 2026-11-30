# COM-2B performance sanity

Measurements are isolated-dev only (Next cold compile, PHP built-in server). Not a load test.

## Account Orders

| Metric | Observation |
| --- | --- |
| Login → orders list (browser) | ~8.9–10.7 s wall (includes navigation + first paint after prior warms) |
| `GET /api/v1/customer/orders` from browser session | 152–363 ms |
| Earlier API seed list/detail | ~153 ms each (`com2b-orders.json`) |
| Order detail after `.next` clear | First compile ~1.9–3.6 s; later navigations interactive |
| Hung compile before cache clear | Indefinite — runner limitation / webpack stuck, not API latency |

## Cart / checkout

| Metric | Observation |
| --- | --- |
| Add to bag POST | 200 once cart-ready |
| Full browser checkout to confirmation | ~70 s wall including waits and responsive loops |
| Error rate on successful acceptance runs | 0 |

## Comparison

COM-2A had no stable Account Orders browser timing to compare. API order list latency remains sub-second on the isolated dataset. No performance “optimization” was invented beyond fixing hydration/readiness markers that prevented successful navigation.
