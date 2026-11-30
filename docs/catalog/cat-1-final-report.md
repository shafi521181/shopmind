# CAT-1 final report

Date: 21 Nov 2026. No deploy, no commit, no reseed, no edit of `backend/.env`, no OpenAI call, and no product insert by this checkpoint.

## 1. Existing architecture

Catalog CRUD, variants, attributes, media, publication, and inventory balances already exist under `App\Services\Catalog` and `staff/catalog`. Public reads use `Product::scopePublished`.

## 2. Capabilities reused

Category, brand, product, variant, media, publication, pricing, and stock status services. Admin editor and storefront PDP. Concierge grounding. Cart add and remove.

## 3. Missing functionality implemented

One change: the shopping lexicon now strips the Bangla word `পণ্য` the same way it strips “products”, so a budget sentence is not left with an unknown keyword. CSV import, CSV export, embeddings, and scheduled publishing were not built.

## 4. Categories

PASS in sqlite: create, nest, reject a cycle, refuse delete while products exist. Shared category `saree` was created by the operator and was not edited.

## 5. Brands

PASS in sqlite: create and refuse delete while products exist. Shared brand `Aarong` was created by the operator and was not edited.

## 6. Products

PASS. Isolated draft, publish, unpublish, and archive hide or show the public slug correctly. Shared published product `pistachio-printed-and-appliqued-cotton-saree` matches MySQL: card 225000 minor units, compare-at 250000, BDT.

## 7. Variants

PASS. Cyan 230000 and Green 225000 match the detail API. Duplicate combination and unique SKU were already enforced and tested.

## 8. Pricing

PASS. Minor units only. Negative price rejected. Compare-at above price marks the saree on sale. Cart line for Green was 225000 and was removed.

## 9. Media

PASS for upload rules in sqlite. Shared API URLs use port 8000 because `APP_URL` is port 8000. The storefront image optimizer requested port 8001. `.env` was not changed.

## 10. Inventory

PASS as documented. Saree on-hand 50, reserved 0, public `in_stock`. Isolated zero on-hand is `out_of_stock` and can still be added to cart. Reservation logic was not changed.

## 11. Publishing

PASS. States are draft, published, archived. Unpublish is draft. Archived is hidden.

## 12. Admin UX

No redesign. Scripted admin browser create: NOT TESTED. The operator already saved the category, brand, and product through Admin.

## 13. Import and export

MISSING. Deferred to CAT-2. Nothing was imported.

## 14. Fixtures

PASS in sqlite only. Labeled `TEST FIXTURE CAT-1`. Not written to MySQL.

## 15. Admin to storefront

Isolated: PASS. Shared: PASS for the operator’s published saree on the public API and PDP heading. Unpublish of that saree was not performed.

## 16. Concierge

PASS for under ৳5,000, shirts under ৳2,000 (no match), on sale, black (no match), and the Bangla budget sentence after the lexicon change. `live_model_called` false. Compare of two live products is BLOCKED because only one product is published.

## 17. AI-2

NOT STARTED. Index plan is in `cat-1-ai2-readiness.md`. MySQL remains the source of price and stock.

## 18. Security

PASS for guest 401 on staff catalog in the isolated test, negative price, PDF upload, and hidden draft. Support-staff denial remains in `AdminCatalogTest`. RBAC was not weakened.

## 19. Performance

Shared list of one product, n=10: p50 465 ms, p95 2310 ms, 0 errors. Isolated list: under 25 queries and under 2 seconds. Not a large-catalog claim.

## 20. Laravel

248 tests, 2591 assertions, 1 failure. The failure is the SSLCommerz sandbox timeout, outside catalog.

## 21. Storefront

TypeScript pass. ESLint 0 errors, 3 warnings. Vitest 132 passed. Production build pass.

## 22. Admin

TypeScript pass. ESLint 0 errors, 2 warnings. One navigation test timed out under parallel load and passed on rerun (43 tests). Production build pass.

## 23. Browser

Headless Chrome 157. PDP heading matched. No hydration line and no `data-cursor-ref`. Images loaded via Next from port 8001. Visible price text was not confirmed. Widths below 768 were NOT TESTED because the emulator did not apply. 768, 1024, and 1440 had no horizontal overflow.

## 24. Files changed

- `backend/app/Services/Ai/IntentExtractionService.php`
- `backend/tests/Feature/Api/V1/Catalog/Cat1IsolatedAcceptanceTest.php`
- `docs/catalog/cat-1-*.md`

## 25. Remaining blockers

`APP_URL` still emits port 8000. `APP_DEBUG` is true. Live LLM is unauthorized. Catalog import and export are not built. Only one published product exists. COM-1.1 finance, cookie, courier, and gateway gates remain. Public launch is not approved.

## 26. CAT-1 recommendation

Accept CAT-1 as the catalog foundation checkpoint. The module was already implemented. This pass validated it, fixed the Bangla generic-word gap, and did not rebuild the admin or storefront.

## 27. AI-2

Not ready to start as an embedding system. The catalog can be indexed later from published MySQL rows. Do not start AI-2 on this checkpoint.

## 28. Public launch

Not ready.

## How to read the results

| Layer | Result |
| --- | --- |
| Code complete for existing catalog CRUD | Yes |
| Automated isolated tests | Pass |
| Shared MySQL, one operator-published product | API and PDP heading verified |
| Production | Not verified |
