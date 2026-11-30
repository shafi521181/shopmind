# AI-1D catalog accuracy

MySQL is the source of truth. On 20 Nov 2026 the public catalog `GET /api/v1/catalog/products` and `GET /api/v1/catalog/products?q=shirt` both returned `total: 0`. `GET /api/v1/catalog/products/f1-1-qa-linen-shirt` returned 404. The database was not reseeded.

## Live concierge

A new guest message, “Show shirts under ৳2,000”, was mapped to a shirt query with a max price of 200000 minor units. The assistant replied “No published products match this request.” The status line was “Published catalog. A live model was not called.” That is the correct grounded result for an empty published catalog.

The panel also showed an older local transcript that still rendered “F1.1 QA Linen Shirt” cards, variant labels, and a Bangla turn. Those cards are stale client history. Choosing Black / M and Add to Bag returned “Could not add this variant to the bag.” The bag stayed at 0 items. Opening `/products/f1-1-qa-linen-shirt` rendered “Product not found. This product is not in the published catalog.”

Shirts under ৳5,000, on-sale, black size M, category, brand, and comparison were not re-run against live MySQL because the published set is empty. They would also be no-match until products are published. They were not invented as passes.

## Automated revalidation

`AiAdminReadinessTest` publishes a shirt, asks for products under 2000 taka, raises the price from 1500 to 4500, and confirms the next turn drops it. A new session reports the updated price. `Http::preventStrayRequests()` is on for the live-looking tests. This is sqlite, not the local MySQL catalog.

Cart add was not changed. It still requires an active variant and writes the current variant price. It does not reserve stock and does not check published status. The stale concierge card failed before a line was created, so the bag stayed empty. The exact API error body for that click was not captured.
