# CAT-1 AI-2 readiness

AI-2 was not started. No embeddings, no vector database, no embedding API.

Searchable today, by SQL `LIKE` and filters:

- Product name and summary
- Category name and slug, including descendants
- Brand name and slug
- Variant name and SKU for color and size filters
- Status through `scopePublished`
- Sale and availability flags

Not searchable as dedicated fields: a separate keyword column, full description in the public card query (`summary` is searched; long description is stored), and locale-specific translations. There is no full-text index.

Existing indexes include unique slugs, `products(category_id, status)`, `products(brand_id, status)`, `published_at`, and variant `(product_id, status)`.

Indexing strategy for a later checkpoint:

1. Index only `published` rows whose `published_at` is in the past and whose search visibility is on.
2. Document fields: name, summary, description, category path, brand, attribute option labels, variant names, SKU.
3. Omit cost, supplier, and inventory quantities. Availability may be a status token, not a quantity.
4. Rebuild or patch a document when publication, name, price, or variant options change.
5. Keep MySQL as the source of price, stock, and id. The index must not override `CatalogGrounding`.

Bangla and English remain a small lexicon until AI-2. Do not treat the `পণ্য` strip as language understanding.
