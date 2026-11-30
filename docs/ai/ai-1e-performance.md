# AI-1E performance

Shared MySQL, empty published catalog, 21 Nov 2026. Durations are client-observed milliseconds against http://127.0.0.1:8001. No rate-limited response is in these samples. HTTP 429 count for this probe: 0.

| Operation | n | Status | p50 | p95 |
| --- | --- | --- | --- | --- |
| GET /api/v1/catalog/products?q=shirt | 20 | 200, total 0 | 124 ms | 381 ms |
| GET missing product slug | 5 | 404 | 149 ms | not computed (n=5, p50 only) |
| POST /api/v1/ai/sessions | 1 | 201 sandbox | 765 ms | same single sample |
| POST chat “Show me shirts under ৳2,000.” | 1 | 200, 0 products, live_model_called false | 598 ms total, catalog_ms 116 | same single sample |
| GET /api/v1/cart | 1 | 200, 0 items | 323 ms | same single sample |

Error rate on the 20 catalog calls: 0. These numbers describe an empty catalog on the local Apache host. They are not a before/after improvement claim, and they do not describe a populated catalog or a live model call.

Isolated sqlite tests were not used as performance evidence.
