# AI-1B contextual shopping

The context bar reads the storefront path.

| Path | Label |
| --- | --- |
| `/` | ShopMind AI |
| `/shop` | Shop |
| `/deals` | Deals |
| `/products/{slug}` | Product `name` from `GET /catalog/products/{slug}` |
| `/categories/{slug}` | Category `name` from `GET /catalog/categories/{slug}` |
| `/brands/{slug}` | Brand `name` from `GET /catalog/brands/{slug}` |
| Anything else | ShopMind AI |

If the catalog request fails, the label falls back to the slug with hyphens replaced by spaces. That is the route the customer is on, not a guessed place.

The bar does not show a city, outlet, or “sync” state. Stock text on a card is the catalog status (`in_stock`, `low_stock`, `out_of_stock`). Any other value is shown as “Stock status unavailable”.

Suggested prompts before the first user message:

- Show shirts under ৳2,000
- Find products on sale
- Show available products
- Black shirt size S
- আমাকে ৫০০০ টাকার মধ্যে শার্ট দেখাও

After a reply, those rows are replaced by `follow_ups` from the chat response. Clicking a row submits that text. The send lock ignores a second click while a request is in flight.

The welcome line uses the authenticated customer’s first name. A guest sees “Hello.” It does not mention a neighborhood or a hub.
