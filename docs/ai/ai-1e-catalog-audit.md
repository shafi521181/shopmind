# AI-1E catalog audit

Shared database: `shopmind ai`. Read on 21 Nov 2026. No rows were updated.

| Table | Rows |
| --- | --- |
| products | 0 |
| product_variants | 0 |
| categories | 0 |
| brands | 0 |
| product_media | 0 |
| inventory_balances | 0 |
| orders | 0 |
| users | 0 |
| settings | 0 |
| ai_sessions | 1 guest sandbox session from the AI-1D no-match turn, plus one additional guest session created by the AI-1E timing probe |
| ai_messages | 2 before the timing probe |

There is no draft, published, or archived product to count. The published catalog is empty because the tables are empty, not because a publication filter is hiding rows. `GET /api/v1/catalog/products` returned `meta.total = 0` on 20 consecutive calls. A missing slug returned 404.

This is not a new publication regression inside `scopePublished`. AI-1D already observed a public total of 0. COM-1.1 historical orders, including `ORD-20261120-KMWR1EMU`, are not present in this database now. They were not restored.

Other schemas on the same MySQL server contain product tables (`shopmind_p1_perf` has 50,000 rows). Those schemas are not the application database. They were not copied, queried for merchandising, or presented as ShopMind inventory.

No existing product was available to propose for temporary publication.
