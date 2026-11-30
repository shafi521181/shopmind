# COM-2B authentication and security

## Auth journeys

| Check | Result | Evidence |
| --- | --- | --- |
| Browser customer login | PASS | Account e2e, login 200 |
| Session persistence / refresh | PASS | Detail reload kept order |
| Logout | PASS | Landed on login |
| Protected account routes | PASS | Post-logout gate |
| Admin login via Vite proxy | PASS | Admin e2e 200 |
| CAT-2.2 optional Vite proxy | Preserved | Admin `VITE_DEV_API_PROXY=http://127.0.0.1:8023` |

Direct browser calls from `127.0.0.1:3023` / `5183` to `8023` remain cookie/CORS-sensitive. Production code was not given hardcoded isolated ports. `backend/.env` was not edited. CSRF and Sanctum were not disabled.

## Commerce boundaries (`com2b-lifecycle.php` + account e2e)

| Check | HTTP / DB outcome |
| --- | --- |
| Missing/invalid CSRF on cart POST | 419 |
| Client price field `unit_price_amount_minor=1` | Ignored; stored price stayed 80000 |
| Quantity 0 | 422 |
| Checkout idempotency replay | 200 same order |
| Cross-customer order GET | 404 |
| Anonymous order GET | 401 |
| Invalid / other customer order page | Error UI (browser) |
| Unauthorized cancel after fulfill | 422 `cancellation_ineligible` |
| Invalid COD over-collection | 422 `invalid_amount` |
| Duplicate COD collection | 422 `duplicate_collection` |
| Refund idempotent replay | Same `refund_ref` |

## Portal values

Staff login uses `portal=staff`. Customer login uses `portal=customer`.
