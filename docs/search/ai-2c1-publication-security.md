# AI-2C.1 publication security

Search documents are not authorization.

`listPublished` still requires:

- `published()` (status published, `published_at` set and not in the future)
- `search_visibility` null or true
- the existing price, brand, category, attribute, and variant constraints in `applyFilters`

`preparePublicSearch` may put product ids from the index into an internal `ids` list. `published()` still drops drafts, archived products, and hidden products. The public controller does not accept `ids` from the client.

Isolated check: a draft "Hidden Draft Saree" in the same brand and color as the published saree was not in the `শাড়ি` result set.

A stale document for an unpublished product cannot become a public card, because hydration and the published scope run after retrieval. This checkpoint did not change publication states, prices, or inventory on the shared product.

Shared row after browser cart add and remove:

- products: 1 published
- search documents: 1
- `updated_at`: 2026-11-20 19:16:01
- reserved: 0
- on hand: 100

No synthetic product was written to shared MySQL.
