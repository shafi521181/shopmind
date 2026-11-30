# AI-FCST-1 — AI Demand Forecasting

**Date:** 2026-11-23  
**Mode:** Deterministic SMA demand forecasting only (no live AI, no inventory/PO mutations, no `.env` edits, no deploy/commit)  
**Public launch:** **NOT READY**

---

## Verdict: **PASS**

Explainable product/variant/warehouse demand forecasts are generated from eligible historical sales, stored with method/window/risk metadata, and exposed on an Admin Forecasting dashboard. Estimates are **advisory only**. Accuracy backtesting was **not** run (`accuracy_status=not_backtested`, `accuracy_mape=null`).

---

## Audit (reuse)

| Layer | Finding |
| --- | --- |
| Sales metrics | `AnalyticsReportService` eligibility pattern (exclude cancelled/returned + failed/refunded) |
| Inventory | `InventoryBalance::available()` + reserved/incoming; `LowStockService` replenishment (threshold-based, not demand) |
| Orders | `orders.warehouse_id`; `order_items.quantity` / `quantity_cancelled` |
| Prior forecast | **MISSING** (ROADMAP-0 #17) |

---

## Eligibility rules (documented)

- Exclude order `status`: `cancelled`, `returned`
- Exclude `payment_status`: `pending` (unpaid), `failed`, `refunded`
- Include: `paid`, `authorized`, `partially_refunded`
- Net units: `max(0, quantity - quantity_cancelled)`
- Warehouse key: `orders.warehouse_id` (isolated; no cross-warehouse mix)

---

## Implemented

1. **SMA baseline** (`sma_daily_baseline_v1`) over configurable calendar lookback (default 90d; tests use 30d).
2. **Horizons** 7 / 30 / 90 — estimated demand, coverage days, stockout risk, suggested reorder qty.
3. **Stock inputs** — available (on_hand − reserved − damaged − quarantine − blocked), reserved, incoming; lead time from preferred `product_supplier` or default.
4. **Sparse/new/zero** — explicit `data_quality` + uncertainty labels; **no fabricated confidence**.
5. **Outlier handling** — winsorize daily spikes vs median × multiplier.
6. **Queued batch** — `GenerateDemandForecastBatch` (retries/backoff), rate-limited queue, hash idempotency.
7. **Storage** — `demand_forecasts` with horizon, method, window, generated_at, accuracy fields (MAPE null).
8. **Admin API** — `GET/POST /api/v1/staff/ai/forecasts*` (`ai.view` read; `ai.manage` generate).
9. **Admin UI** — `/ai/forecasting` filters + risk KPIs + uncertainty copy; never creates POs.

---

## Production notes (not configured this checkpoint)

| Config / env name | Purpose | Default |
| --- | --- | --- |
| `AI_FORECAST_ENABLED` | Feature toggle | true |
| `AI_FORECAST_HORIZONS` | `7,30,90` | as listed |
| `AI_FORECAST_INPUT_WINDOW_DAYS` | Lookback | 90 |
| `AI_FORECAST_MIN_HISTORY_DAYS` | Sparse threshold | 14 |
| `AI_FORECAST_DEFAULT_LEAD_TIME_DAYS` | Lead time fallback | 7 |
| Queue worker | Async regenerate | required for async mode |

### Backtesting / live AI

- **Backtesting:** **NOT RUN** — do not claim forecast accuracy.
- **Live AI / external demand APIs:** **NOT USED** / unauthorized.

---

## Files (primary)

**Backend:** migration `demand_forecasts`; `DemandForecast`; `Services/Ai/Forecasting/*`; `GenerateDemandForecastBatch`; `AdminDemandForecastController`; routes; `shopmind.ai.forecast`; `AiFcst1DemandForecastTest`

**Admin:** `AiForecastingPage`, `services/forecasting.ts`, nav + route + `AiLayout` link

**Docs:** `docs/roadmap/ai-fcst-1-final-report.md`

---

## Tests

| Suite | Result | Exit |
| --- | --- | --- |
| `AiFcst1DemandForecastTest` (6) | **40 assertions passed** | **0** |

Full regression: **not run**. Browser E2E: **SKIPPED**.

---

## Calculation verification (fixtures)

| Check | Result |
| --- | --- |
| Cancelled / unpaid / refunded / cancelled qty excluded | PASS |
| Warehouse A≠B isolation | PASS |
| Deterministic SMA + sparse/zero labels | PASS |
| Available/reserved/incoming used; inventory unchanged | PASS |
| Permissions + API advisory flags | PASS |
| Idempotent regenerate | PASS |

---

## Remaining blockers (launch)

- Holdout backtesting / MAPE pipeline
- Optional neural or vendor demand models (authorized live only)
- Broader CRED-0 / ROADMAP-0 launch gaps

**Public launch: NOT READY**

---

## STOP

AI-FCST-1 complete. Do not proceed to later checkpoints in this turn.
