# AI-2B embedding storage decision

No embedding table was created. Fabricated vectors would be worse than no vectors.

When a later checkpoint authorizes a real model, store a side table keyed by `product_id` plus model id, dimension, version, source `content_hash`, and generated time. Do not put the vector on `products`. MySQL 8.4 has no pgvector equivalent in this project. Exact comparison of stored vectors is acceptable only for a small evaluation set. A full-table vector scan is not a production plan.

The AI-2A `content_hash` remains the signal for whether a future vector is stale. Price and publication stay on the catalog tables.
