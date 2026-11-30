# FX-1 — International Currency & Exchange Rate Integration

**Date:** 2026-11-23  
**Mode:** Deterministic local/mock rates only (no real FX HTTP, no `.env` edits, no payment-currency change, no deploy/commit)  
**Public launch:** **NOT READY**

---

## Verdict: **PASS**

Storefront can select display currencies (BDT, USD, EUR, GBP) with server-authored rates. **BDT remains the authoritative settlement, checkout, payment, refund, loyalty and inventory-valuation currency.** Converted amounts are labeled estimates. Live FX accuracy remains **UNVERIFIED**.

---

## Audit (reuse)

| Layer | Finding |
| --- | --- |
| Money | `App\Support\Money` + storefront/admin `formatMoney` (minor units, BDT default) |
| Commerce | `currency_code` on cart/order; checkout/payments always BDT |
| Storefront shell | Locale control present; currency was hard-coded `BDT` (no switcher) |
| Prior FX | **MISSING** (ROADMAP-0 #28; CRED-0 FX source missing) |

---

## Implemented

1. **Config** — `shopmind.fx`: settlement `BDT`, display list, mock rates, TTL, rounding `half_up`, accuracy `UNVERIFIED`.
2. **Provider abstraction** — `ExchangeRateProvider`; `LocalMockExchangeRateProvider` (deterministic); `LiveExchangeRateProvider` stub refuses without auth / unwired vendor.
3. **Storage** — `exchange_rates`: base/quote, rate, source, effective/fetched/expires, mock flag, meta (no secrets).
4. **Conversion** — `CurrencyConversionService` BCMath half-up minor-unit math; stale/missing → safe fallback; client rates prohibited.
5. **Public API** — `GET /api/v1/fx/currencies`, `GET /api/v1/fx/convert` (settlement→display only).
6. **Admin** — `GET /staff/fx/settings`, `POST /staff/fx/rates/refresh` (mock only; api_key prohibited); Currency & FX settings page.
7. **Storefront** — `CurrencyProvider` + preference persistence; selector in header; ProductPrice / cart / checkout show estimates + **BDT charged**.

---

## Files (primary)

**Backend:** migration `exchange_rates`; `ExchangeRate`; `Services/Fx/*`; `PublicFxController`; `AdminFxController`; `shopmind.fx`; routes; `Fx1CurrencyTest`

**Storefront:** `lib/fx.ts` (+ test); `format-money.ts`; `CurrencyProvider`; `LocaleCurrencyControls`; `ProductPrice`; cart/checkout labels; `fx-api.ts`; layout wire-up

**Admin:** `FxSettingsPage`; `fx-settings.ts`; route + nav

**Docs:** `docs/roadmap/fx-1-final-report.md`

---

## Tests

| Suite | Result | Exit |
| --- | --- | --- |
| `Fx1CurrencyTest` (8) | **46 assertions passed** | **0** |
| `fx.test.ts` + `format-money.test.ts` + `shell.test.ts` (7) | **passed** | **0** |

Full regression / browser E2E: **not run**.

---

## Verification

| Check | Result |
| --- | --- |
| BDT settlement locked / order totals unchanged | PASS |
| Client-supplied `rate` rejected | PASS |
| Staff-only admin FX; no secrets in payload | PASS |
| No outbound HTTP / live FX in tests | PASS |
| Stale rate not used (`resolveRate` null); unsupported fallback | PASS |
| Half-up deterministic conversion | PASS |
| Live FX accuracy | **UNVERIFIED** (mock only) |

---

## Remaining blockers (public launch)

- No authorized live FX vendor / credentials (CRED-0)
- Mock rates are not market-accurate
- Scheduled refresh / multi-base cross rates not implemented
- Inventory/COGS/finance reports remain BDT-only (intentional)
- Ops docs for rate monitoring and expiry alerts

**Public launch: NOT READY**
