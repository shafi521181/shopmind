# P1 API resources

List endpoints already returned paginated rows. The product list resource (`AdminProductListResource`) returns one thumbnail, the default variant’s sku and price, brand, category, and stock. It does not return the variant matrix, specifications, or the gallery.

Measured payload sizes did not change between `p1-before.json` and `p1-after.json`. Examples: products 11,225 bytes, categories 2,313, orders 999, analytics 5,041, audit events 16,252, CMS pages 12,680. CMS page bytes are the page rows plus `sections_count`, not a section tree. The show endpoint still loads sections.

## Query changes that affect list responses

- Product lists no longer run a full-table `MIN(id)` variant subquery. The default variant, or the earliest variant when none is default, is still returned.
- Product list SQL no longer reads `summary` or `description`.
- Article lists no longer select `body`. The article show endpoint still returns it.

Detail endpoints were left intact. Product show stayed 14 queries / 2,663 bytes on the baseline and 13 queries / 2,522 bytes after the list-query edit.
