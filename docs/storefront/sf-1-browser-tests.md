# SF-1 browser tests

Date: 2026-11-20. Storefront `http://127.0.0.1:3000`. API `http://127.0.0.1:8001`.

| Page | Result |
|---|---|
| `/` | Live products: F1.1 QA Linen Shirt, M4 Acceptance Widget, Lumina Acoustic Wireless, Heritage Jamdani Stole. Best-seller section empty. AI section empty. Journal empty. No “Loved by Our Customers” quotes. |
| `/shop` | 12 of 17. Names match the catalog API, not Sony WH-1000XM5. |
| `/shop?page=2` | 5 of 17. Different products from page 1. |
| `/categories/fashion-silks` | 12 of 13. Pagination present. |
| `/brands` | 3 brands. Counts from published products. |
| `/search?q=linen` | One result: F1.1 QA Linen Shirt. Range ৳1,990. In stock 1. |
| `/deals` | 2 active offers: linen shirt ৳1,990 and M4 Acceptance Widget. No pagination. |
| `/products/f1-1-qa-linen-shirt` | Title, SKU QA-LINEN-BLACK-S, ৳1,990, In stock, variants Black/S through Navy/S. |
| `/products/sony-wh-1000xm5` | “Product not found.” Design PDP not rendered. |
| `/journal` | “No published articles yet.” |
| `/help/faq` | “No published FAQ articles yet.” Search field present. |
| `/corporate` | RFQ form. No fixture product grid. |

Mobile: shop at 390×844 still showed the same 12 products, “Showing 12 of 17”, and page 1 / page 2. The header collapsed; product headings and pagination remained.

Console: no error toast was visible on these pages. A full console export was not captured. One catalog image URL is stored against port 8000 and can fail to load. That is a media URL, not a fixture fallback.

API timings from curl, one sample each: products 44 ms, featured 35 ms, on-sale 54 ms, articles 35 ms, knowledge base 43 ms. All HTTP 200.
