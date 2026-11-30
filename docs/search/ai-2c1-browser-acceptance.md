# AI-2C.1 browser acceptance

Browser: Cursor IDE browser (Chrome with `data-cursor-ref` injected on elements). This is not a clean headless Chrome pass. Shared catalog was not modified. Cart ended empty.

Environment: storefront `http://127.0.0.1:3000`, API `http://127.0.0.1:8001`. The first search load failed because MySQL was down and the page showed "We couldn’t search the catalog right now" instead of an empty result list. The checks below are after the existing MySQL server was started.

## Search URLs

| URL | Result |
| --- | --- |
| `/search?q=saree` | PASS. One card, ৳2,250, compare ৳2,500, in stock, href `/products/pistachio-printed-and-appliqued-cotton-saree`. |
| `/search?q=শাড়ি` | PASS. Search box value `শাড়ি`. Same card. |
| `/search?q=aarong` | PASS. Same card. |
| `/search?q=green%20saree` | PASS. Same card. |
| `/search?q=unknown-product` | PASS. "No matching products". No invented card. |

## Header, product, cart

| Step | Result |
| --- | --- |
| Header submit `শাড়ি` | PASS. URL `/search?q=%E0%A6%B6%E0%A6%BE%E0%A6%A1%E0%A6%BC%E0%A6%BF`. Saree card present. |
| Header submit `Aarong saree` | PASS. URL `/search?q=Aarong%20saree`. Saree card present. |
| Result click "View Options" | PASS. PDP `/products/pistachio-printed-and-appliqued-cotton-saree`. |
| Cyan selected | PASS. Add to Bag label ৳2,300. |
| Green selected | PASS. SKU `PISTACHIO-PRINTED-AND-AP-GREEN`. Add to Bag label ৳2,250. |
| Add green | PASS. Header bag "Bag, 1 items". |
| `/cart` | PASS. Line "Green", SKU above, ৳2,250. |
| Remove | PASS. "Bag, 0 items". Empty bag copy present. |
| Back | PASS. Returned to the PDP. |
| Forward | PASS. Returned to `/cart`. |
| Reload `/search?q=saree` | PASS. Saree card present again. |

After remove, shared MySQL still had reserved 0, on hand 100, and the product `updated_at` of 2026-11-20 19:16:01.

## Console and hydration

The Next.js dev overlay reported one hydration warning on `/search`. The diff was the IDE attribute `data-cursor-ref` on the Home breadcrumb link inside `AiSearchResultsDesignView`. Server HTML had the attribute (injected before hydration) and the client render did not. That is the IDE browser, not an application branch. No catalog API error appeared in the storefront log after MySQL was up. The earlier log line is the 408 timeout from the database outage.

Direct API `GET /api/v1/ai/search?q=শাড়ি` during the same session: `lexical_enhanced`, `ai-2b.1`, `semantic_available=false`, `is_sandbox=true`, one product. The concierge chat UI was not re-walked in this pass. Its retrieval contract was checked on the API.
