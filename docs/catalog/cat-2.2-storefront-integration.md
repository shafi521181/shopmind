# CAT-2.2 storefront integration

Isolated API `http://127.0.0.1:8012` and isolated storefront `http://127.0.0.1:3013`. The storefront process used hybrid mode and `NEXT_PUBLIC_USE_CATALOG_FIXTURES=false`. Live mode was not used: an empty isolated CMS database makes navigation, footer, and CMS page reads throw, and hybrid mode lets that chrome fall back while catalog reads stay on the API.

The shared storefront on port 3000 was not pointed at this database.

## Why the labels were missing

`ProductDetailView` already renders `brand.name` and `category.title`. The page previously found those objects only by matching `brandId` and `categoryId` against separate list responses. The public product payload already includes `brand` and `category` with `name` and `slug`.

`mapProductCard` now copies `brandName`, `brandSlug`, `categoryTitle`, and `categorySlug`. The product page uses the list match first and those payload fields when the list match is missing. The page layout was not redesigned.

## Isolated product

`GET /api/v1/catalog/products/cat22-interrupt-1` returned name `CAT22 Interrupt 1`, brand `CAT22 Mill`, category `CAT22 Shirts`, price `100.00` BDT (10000 minor), one variant `CAT22-INT-1`, availability `out_of_stock`, and `media: []`.

Headless Edge on the product page:

| Check | Result |
| --- | --- |
| Title | visible |
| Brand | visible. CSS uppercase made the text `CAT22 MILL`; the check was case-insensitive |
| Category | visible |
| Price | visible |
| Stock | `Out of stock` |
| Image | `/placeholders/product.svg` through the Next image optimizer |
| Mobile 390x844 | heading visible |

Import stock policy was not changed. The variant stays out of stock because the import does not write inventory. A second variant was not present on this fixture, so variant selection was not exercised.

`GET /api/v1/catalog/products?q=Pistachio` on port 8012, while `shopmind_cat22` was empty after `migrate:fresh`, returned `total` 0. The shared saree was not served by the isolated API.
