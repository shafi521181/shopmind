# CAT-2 search integration

Import uses `ProductCatalogService::create` and `update`, which save the product. `CatalogSearchObserver` already calls the indexer. Draft products are not eligible, and the import test asserts no `product_search_documents` row exists after execute.

The same test then calls `ProductPublicationService::transition` to `published`. One search document is created, and `GET /api/v1/catalog/products?q=Capstone%20Transfer%20Lamp` returns `meta.total` of 1. That query uses the existing catalog search path. Ranking, the lexical candidate cap of 200, and suggestion scoring were not changed.

Inventory-only indexing does not apply, because this importer does not write inventory.

Storefront pages were not pointed at the SQLite fixture. The running storefront still reads the shared MySQL catalog, which was not given the fixture product.
