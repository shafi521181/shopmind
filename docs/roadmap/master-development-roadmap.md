# Master development roadmap

Audit date: 2026-11-20. Dependency order. Audit only; nothing in this list was built.

## Preserve

- Apache API at `http://127.0.0.1:8001` with OPcache.
- `Illuminate\Support\Env::disablePutenv()` at the top of `backend/bootstrap/app.php`.
- Product list index `products_deleted_updated_id_index`.
- Slim product list columns and correlated variant subquery.
- Admin related-product search (two characters, abortable).
- Catalog fixture fallback stays off for listing reads.
- `/Design` stays untouched.

## Checkpoints

### SF-1 — Storefront catalog and CMS truth

Depends on: current catalog API.

- Shop, category, brand, and search views render only API products when fixtures are off.
- Deals read campaigns or show an honest empty state.
- Homepage and journal read CMS or show an honest empty state.
- Remove fixture prices, ratings, and stock from those views.
- Keep the approved layouts.

Exit: those routes show API data or an explicit error. No fixture product titles.

### SF-2 — Live cart, wishlist, coupons, checkout

Depends on: SF-1, existing `cart/*` and `checkout/*` APIs.

- Replace `services/cart.ts` fixture pricing with the cart API.
- Persist wishlist or remove the badge until an API exists. There is no wishlist route today.
- Coupons call the promotion API. Delete the fixture coupon success path.
- Checkout starts a session, quotes shipping, and submits COD in sandbox or test mode.
- Online payment uses the existing initiate and callback routes only when env is present. If env is absent, show COD and a clear unavailable state for cards and wallets.

Exit: one COD order created through the storefront against the dev API. No fixture order message.

### SF-3 — Account, tracking, returns

Depends on: SF-2.

- Account orders call `customer/orders`.
- Tracking uses that payload.
- Returns call `POST /returns`.

Exit: the SF-2 order is visible to the customer who placed it and hidden from another customer.

### COM-1 — Staff fulfill that order

Depends on: SF-2.

- Allocate, pick, pack, dispatch, deliver, COD collect.
- Stock movement matches the shipment.
- Refund path remains unused until a paid capture exists.

Exit: staff can move the test COD order to delivered without manual database edits.

### AI-1 — Assistant on the live catalog

Depends on: SF-1. Does not block COD launch.

- Storefront assistant calls `/ai/sessions` with fixtures off.
- Sandbox remains the default when OpenAI is unset.
- Answers cite catalog products only.
- Description assist stays refused without a key.

Exit: a sandbox chat returns catalog products that exist in MySQL. A missing key does not invent a description.

### POST — After launch

No dependency on each other except as noted.

- Abandoned-cart sender on the database queue.
- Loyalty earn on delivered orders.
- GA4 and Meta CAPI with consent.
- PWA shell.
- FX only with a rate source.
- WhatsApp, Messenger, and Instagram only after real adapters replace `UnavailableLiveChannelProvider`.
- LinkedIn and TikTok stay out until an official API is chosen.
- Forecast, visual search, fraud scoring.

## Superseded sequence

Earlier F1 notes assumed more admin merchandising before storefront purchase. Admin PIM, inventory, CMS, promotions, POS, and RBAC already have APIs. The next implementation task is SF-2’s cart adapter, after a short SF-1 pass that stops deals and homepage from showing design products beside live shop products.
