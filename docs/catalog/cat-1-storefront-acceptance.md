# CAT-1 storefront acceptance

## Isolated API

PASS. Admin category, brand, product, image, publish, hide, and archive followed the staff and public contracts. Cart behavior for the fixture was not given a second add because the AI-1E cart test already covers add, update, and remove, and this checkpoint added then removed the shared Green variant.

## Shared storefront

PASS for the one published product, read-only plus a cart line that was removed.

- Public list total 1, slug `pistachio-printed-and-appliqued-cotton-saree`
- Card price 225000 minor units, compare-at 250000, currency BDT, availability `in_stock`
- Detail variants Cyan 230000 and Green 225000 match MySQL
- Headless Chrome 157 opened the PDP. The heading was the product name. `data-cursor-ref` count was 0. No hydration console line was captured on that load
- Gallery requests went to `http://127.0.0.1:3000/_next/image` with the storage URL rewritten to port 8001
- The visible price string was not confirmed in that snapshot. The API price was confirmed
- Device-metric overrides did not stick below 768px (`innerWidth` stayed near 980). Those widths are NOT TESTED. At 768, 1024, and 1440, `innerWidth` matched and horizontal overflow was false
- Add to cart of variant 25 succeeded at 225000 minor units and the line was deleted. Bag left empty. No checkout

Unpublish of the shared saree was not done. Hiding a published product was verified only in sqlite.
