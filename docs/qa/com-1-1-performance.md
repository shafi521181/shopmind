# COM-1.1 performance

Apache, OPcache, port 8001, and `Env::disablePutenv()` were left in place. Checkout and payment endpoints were not load-tested.

## In-process public samples

20 sequential requests from one PHP cURL process against `127.0.0.1:8001`. All HTTP 200. Times are transfer time inside that process, not browser time.

| Endpoint | p50 | p95 | Errors |
| --- | --- | --- | --- |
| `GET /api/v1/health` | 67.1 ms | 78.2 ms | 0/20 |
| `GET /api/v1/catalog/products?per_page=12` | 101.2 ms | 111.5 ms | 0/20 |
| `GET /api/v1/catalog/products/f1-1-qa-linen-shirt` | 113.4 ms | 136.6 ms | 0/20 |
| `GET /api/v1/cart` | 101.8 ms | 123.2 ms | 0/20 |

P1’s warm public-catalog p50 was about 58–96 ms, measured inside the earlier benchmark method. These samples are slower than that p50 and are not claimed as a regression or an improvement: the method, machine load, and catalog size (including the temporary race products, later drafted) are not the same run.

## Not measured this session

Authenticated p50/p95 for customer order history, order detail, admin order list, inventory list, and fulfillment detail were not captured by a repeatable script. A login-based probe was not run, so no session cookie was minted for the benchmark. The browser journey did load the admin order detail successfully, which is a functional check, not a latency sample.

Checkout session creation was not timed under concurrency.

Error rate on the four public endpoints above: 0.
