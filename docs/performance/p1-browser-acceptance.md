# P1 browser acceptance

Admin: `http://127.0.0.1:5174`, API `http://127.0.0.1:8001`, already signed in as Demo Admin. Checked in the Cursor browser on 2026-11-19.

| Page | Result |
| --- | --- |
| Dashboard | Orders, inventory alerts, tickets, and analytics requests completed. Slowest observed API about 181 ms. Duplicate calls match `StrictMode` in dev. |
| Products | 19 products in the summary, rows rendered with sku, price, and dates. List request 153 ms. Search `Lumina` issued one request and left one row. Previous/Next disabled on a single page, which is correct. |
| Categories | Heading “Category management”. Slowest API 192 ms. |
| Brands | Heading “Brand management”. Slowest API 74 ms. |
| Attributes | Heading “Attributes”. Slowest API 135 ms. |
| Orders | Heading “Orders”. Slowest API 118 ms. |
| Customers | Heading “Customers”. Slowest API 101 ms. |
| Inventory stock | Heading “SKU stock balances”. Slowest API 158 ms. |
| Suppliers | Heading “Supplier management”. Slowest API 151 ms. |
| Coupons | Heading “Coupon management”. Slowest API 120 ms. |
| CMS pages | Heading “Page directory”. Slowest API 68 ms. |
| CMS media | Heading “CMS media library”. Slowest API 114 ms. |
| Product media | Heading “Product media library”. Slowest API 144 ms. |
| Sales analytics | Heading “Sales & revenue analytics”. Slowest API 154 ms. |
| Staff | Heading “Staff directory”. Slowest API 110 ms. |
| Audit log | Heading “Immutable audit log explorer”. Slowest API 147 ms. |
| Reviews | Heading “Review moderation”. Slowest API 91 ms. |
| Tickets | Heading “Support ticket management”. Slowest API 83 ms. |
| Product editor | Heading “Lumina Acoustic Wireless” for product 2. Product request 238 ms on a full reload that also queued selector calls. |

No page rendered an error heading. Console errors were not separately exported; the pages above showed their data headings and tables.

Usable-time target (1 second) is met for these list pages on the observed API completion times. The 300 ms route-transition target is met for the same transitions when the code is already loaded. The product editor’s extra `products?per_page=50` call is still on the critical path together with the other selector calls; they now start in parallel with the product fetch.
