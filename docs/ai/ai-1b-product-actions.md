# AI-1B product actions

Cards render only fields returned by the API.

- Image: `image_url` / `image_alt`. The card requests `/storage/...` from the storefront API origin, because the stored URL host can still be `APP_URL` port 8000. If there is no URL, the card says “No image”. The design’s remote demo photos are not used.
- Title: `title` or `name`.
- Price: `price_amount_minor` divided by 100, shown in ৳ for BDT. A missing price is “Price unavailable”.
- Compare-at: shown struck through only when `compare_at_amount_minor` is greater than the price. No “Save” badge is invented.
- Stock: catalog status for the selected variant, otherwise the product status.
- Category eyebrow: category name, otherwise “Catalog”.

## Variant and bag

- One variant, or exactly one variant with `matches_request`, is selected.
- More than one variant and no single match shows a select. Add to Bag stays disabled until a variant is chosen.
- Add to Bag calls `LiveCartProvider.addItem(variantId, 1)`.
- `out_of_stock`, or a status the card does not recognize, cannot be added.
- A cart error stays on the card. Stock and reservation rules are unchanged.

## View and compare

View Product links to `/products/{slug}` when a slug is present.

Compare is shown only when that reply contains at least two products. It posts those ids to `POST /ai/compare` and shows the returned attribute rows and disclaimer. It does not invent a second product.

Photo search and voice input stay disabled. There is no upload or transcription contract, and AI-1B does not add visual search.

Placing an order and taking payment remain outside the assistant. The chat payload’s `actions_forbidden` flags are not turned into buttons.
