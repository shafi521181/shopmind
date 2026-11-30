# CAT-2 import modes

`create_only` rejects a SKU that already exists, including a trashed SKU, because the variant writer checks `withTrashed()`.

`update_existing` rejects a SKU that does not exist. It updates the product and the matched variant. It does not change status or `published_at`.

`upsert` creates when the SKU is new and updates when the SKU exists. Grouping still uses `product_group`, and the product id comes from the first matched variant.

A price that differs from the stored minor amount increments `price_changes`. Execute then requires `acknowledge_price_changes`. Without it the API returns 422 and the price stays as it was.

Stock is not an import mode. `InventoryBalance` is not written.

New products are draft. Publishing remains `ProductPublicationService::transition`.
