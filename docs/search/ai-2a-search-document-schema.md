# AI-2A search document schema

Migration: `backend/database/migrations/2026_11_21_000000_create_product_search_documents_table.php`.

The migration creates an empty table. It does not rebuild or edit products.

| Column | Purpose |
| --- | --- |
| `id` | Surrogate key. |
| `product_id` | Unique foreign key to `products`, cascade on delete. One row per product. |
| `title` | Current product name, truncated to 255 characters. |
| `normalized_title` | Normalized name for exact folded lookup. Indexed. |
| `searchable_text` | Bounded public text used by phrase `LIKE`. |
| `content_hash` | SHA-256 of `searchable_text`. Unchanged content does not bump the version. |
| `document_version` | Increments when the hash changes. |
| `source_updated_at` | Product `updated_at` observed at index time. Indexed. |
| `indexed_at` | When this projection was written. |
| `created_at`, `updated_at` | Row timestamps. |

No customer, supplier, cost, stock quantity, or staff note columns exist.

`FULLTEXT` was not added. MySQL `FULLTEXT` is a poor fit for Bangla phrase search, and the isolated tests run on SQLite. `EXPLAIN` on the shared table for `searchable_text LIKE '%saree%'` used `type=ALL`, `key=null`, `rows=1`. That plan is expected for one row and is not a large-catalog claim.

Shared rebuild after the migration: 1 eligible product, 1 document, 0 missing, 0 stale, document version 1. The product `updated_at` stayed `2026-11-20 19:16:01`.
