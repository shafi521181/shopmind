# COM-2A authorization and security

| Case | HTTP |
| --- | --- |
| Anonymous customer order read | 401 |
| Anonymous staff confirm, no origin | 401 |
| Staff confirm with the storefront origin and no CSRF cookie | 419 |
| Customer calling staff confirm | 403 |
| Other customer reading the order | 404 |
| Support COD reversal | 403 |
| Manager COD reversal | 200 |
| Negative quantity | 422 |
| Quantity above available stock | 422 `insufficient_stock` |
| Quantity whose goods total exceeds the COD cap, before the stock case was isolated | 422 `cod_amount_exceeded` |
| Draft product | 422 `product_unavailable` |
| Inactive variant | 422 `variant_unavailable` |
| Client price and client checkout total | Ignored |
| COD marked paid without collection | 422 `cod_collection_required` |
| Duplicate collection | 422 `duplicate_collection` |
| Delivered cancel | 422 `cancellation_ineligible` |

Responses checked for these failures did not include `Stack trace`.

A clock-expired session was not opened. Browser keyboard focus order and an on-screen error announcement were not walked. Cart merge on MySQL was not repeated.
