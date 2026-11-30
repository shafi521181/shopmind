# CAT-2.1 storefront integration

All of this used `shopmind_cat21` through `http://127.0.0.1:8011`. No order or checkout call was made. The shared storefront on port 3000 was not reconfigured.

## Draft is hidden

Before publication, `GET /api/v1/catalog/products?q=CAT21%20Test%20Cotton%20Shirt` returned `data: []` and `meta.total` 0. The database row was draft, `published_at` null, and search document count 0.

## Publication

Publication used `ProductPublicationService::transition` to `published` for the isolated shirt only, as the isolated staff user. The script printed:

- `after_status=published`
- `after_published_at=2026-11-21 09:22:32`

`php artisan queue:work --stop-when-empty --max-jobs=20` then processed `IndexProductSearchDocument` twice and exited. A second read printed `search_documents=1`. Price, SKU, and inventory were unchanged: inventory stayed 0.

## Public API after publication

`GET /api/v1/catalog/products?q=CAT21%20Test%20Cotton%20Shirt` returned total 1.

The product payload included:

- slug `cat21-test-cotton-shirt`
- brand CAT21 Mill / `cat21-mill`
- category CAT21 Shirts / `cat21-shirts`
- price 180000 minor units, formatted 1800.00, currency BDT
- variants `CAT21-SHIRT-BLACK-M` at 180000 and `CAT21-SHIRT-BLACK-L` at 185000
- attributes Color Black / Size M and Color Black / Size L
- `primary_image` null and `media` empty
- availability `out_of_stock` because the import does not write inventory

`GET /api/v1/catalog/search/suggestions?q=CAT21` returned that product, brand CAT21 Mill, and category CAT21 Shirts. No other product was in the payload.

## Next.js

`NEXT_PUBLIC_INTEGRATION_MODE=live` against this empty CMS database returned 500 for `/search`. The server log showed `nav_empty`, `footer_empty`, and `cms_page_not_found`. Those menus and editorial pages are not part of the imported product.

The storefront process was restarted with temporary environment only:

- `NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8011/api/v1`
- `NEXT_PUBLIC_INTEGRATION_MODE=hybrid`
- `NEXT_PUBLIC_USE_CATALOG_FIXTURES=false`

Hybrid mode lets missing chrome fall back. The catalog fixture flag was explicitly false, so listing and product reads stay on the API. The product name exists only in `shopmind_cat21`.

Next.js 15.5.29 on `127.0.0.1:3012` logged:

- `GET /search?q=CAT21%20Test%20Cotton%20Shirt` 200
- `GET /shop` 200
- `GET /products/cat21-test-cotton-shirt` 200

The Edge session then recorded:

- search page showed the shirt and did not show the Pistachio saree
- shop page showed the shirt
- product page showed both `Black / M` and `Black / L`
- price text `৳1,800`
- first image URL contained `/placeholders/product.svg`
- the heading was visible at 390x844
- browser calls to port 8001: 0

Brand and category names were not in the product-page text. The public API payload does contain both. The variant buttons render as disabled because availability is `out_of_stock`.

## Result

PASS for draft hiding, separate publication, public API, search document, suggestions, listing, product URL, price, both variant labels, and image fallback.

PARTIAL for the rendered brand and category names, and for selecting the second variant. The second variant is visible and disabled because no inventory was written.
