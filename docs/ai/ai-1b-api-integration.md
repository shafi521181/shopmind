# AI-1B API integration

The browser calls the existing Laravel API through `storefront/src/services/live/ai-api.ts` and `api-client`. It does not call OpenAI.

| Action | Endpoint |
| --- | --- |
| Create session, once per conversation | `POST /api/v1/ai/sessions` |
| Restore messages | `GET /api/v1/ai/sessions/{token}` |
| Send a prompt | `POST /api/v1/ai/sessions/{token}/chat` |
| Compare two or more returned products | `POST /api/v1/ai/compare` |
| Browsing label | `GET /api/v1/catalog/products/{slug}`, `/catalog/categories/{slug}`, or `/catalog/brands/{slug}` |
| Add to bag | Existing cart `POST /api/v1/cart/items` via `LiveCartProvider` |

`GET /ai/search` is not called by the panel. Chat already returns the catalog-grounded `products` array from AI-1A.

`Show shirts under ৳2,000` is normalized to “under taka 2,000”. The price parser now accepts the currency word before the amount, and `taka` / `tk` / `bdt` are removed from the search keywords. Without that, the prompt searched for “shirt taka” and matched nothing.

Catalog image URLs are rewritten in the card from `/storage/...` onto the storefront API origin. Laravel `Storage::url()` still uses `APP_URL` (`http://127.0.0.1:8000`), which is not the API the apps call.

## Session rules

- The session is created on the first send, not when the panel opens or re-renders.
- The same token is reused until it is rejected.
- `401` keeps the draft and asks the customer to sign in again.
- `403`, `404`, and `ai_session_expired` drop the stored token. The next send starts a new session. Nothing is retried automatically.
- `422` shows the API message and keeps the draft.
- `429` reads `Retry-After` from `ApiError.retryAfterSeconds`. The countdown blocks another send. The draft stays. There is no automatic retry.
- `500`, timeout, and network errors keep the draft.
- `sandbox_response` is never rendered. The assistant bubble uses `message`.
- The footer says a live model was not called unless `live_model_called` is true and `provider_mode` is `openai`.

## Catalog card

`CatalogGrounding::toPublicCard` now includes `image_url` and `image_alt` from the primary non-video media row already loaded with the product, and `compare_at_amount_minor` only when that amount is greater than the card price. No new route was added. AI feature tests: 12 passed, 115 assertions (`backend/storage/logs/ai1b-phpunit.xml`).
