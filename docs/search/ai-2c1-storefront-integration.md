# AI-2C.1 storefront integration

## Page

`storefront/src/app/(storefront)/search/page.tsx` is unchanged. It still:

- reads `searchParams` through `parseListingQuery` (trim, default sort `relevance`, page size default 12, max 48)
- loads `loadProductListing` and brands
- renders `AiSearchResultsDesignView` on success
- renders `CatalogUnavailable` ("We couldn’t search the catalog right now") when the catalog request fails

That error state was observed when MySQL was down. The page did not replace the failure with sample products.

## Request change

`storefront/src/services/live/catalog-api.ts` `listingParams`:

- `sort=relevance` and a non-empty `q` sends `sort=relevance`
- `sort=relevance` and no `q` sends `sort=newest` so category and shop listings keep the previous default
- `best_selling` still maps to `featured`
- prices are still sent as minor units (`major * 100`)

No client-side synonym list was added. Product cards still go through `mapProductCard`.

## Tests

- `catalog-api.test.ts`: relevance without `q` expects `sort=newest`. `q=silk` with relevance expects `sort=relevance`.
- `listing-query.test.ts`: `"  শাড়ি  "` trims to `শাড়ি` and round-trips through `listingQueryToSearchParams`.

## Shared catalog browser result

After MySQL was available, these storefront URLs each showed one card, "Pistachio Printed and Appliqued Cotton Saree", price ৳2,250, in stock, link `/products/pistachio-printed-and-appliqued-cotton-saree`:

- `/search?q=saree`
- `/search?q=শাড়ি` (address bar stayed percent-encoded; the search box showed `শাড়ি`)
- `/search?q=aarong`
- `/search?q=green%20saree`

`/search?q=unknown-product` showed the existing empty state: "No matching products" / "We won’t invent results."

Direct API checks on `http://127.0.0.1:8001` matched that: one card at 225000 minor units for the four supported queries, `meta.total=0` for `unknown-product` and for `under 2200`, and the saree included for `under 2500`.
