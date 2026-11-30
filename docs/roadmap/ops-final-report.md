# OPS-FINAL — Multi-Warehouse, POS & Operational Hardening

**Date:** 2026-11-23  
**Mode:** Focused ops hardening; no `.env` edits; no shared MySQL mutations/migrations/reseed; no real payment/courier; no deploy/commit  
**Baselines:** `roadmap-1-gap-reaudit.md`, `pos-dev-1-final-report.md`, existing inventory/POS suites  
**Public launch:** **NOT READY**

---

## Verdict: **PASS** (code + focused auto scope)

Warehouse transfers, reservations, returns/refunds, and cash POS share one inventory ledger with row locks, movement audit trails, and RBAC. OPS-FINAL closed under-receive stock leak, restock re-decision flip, refund over-count race, and receive idempotency. **Hardware device lab, queue-worker soak, browser E2E, and multi-process MySQL concurrency remain separately classified — not claimed PASS.**

---

## Audit → gaps closed

| Area | Pre-OPS-FINAL | Change |
| --- | --- | --- |
| Reservations / ATS | Solid (`lockForUpdate`, `assertAvailable`) | Idempotency re-check inside txn + unique-violation re-fetch |
| Transfers ship | Audited + ledgered | Unchanged |
| Transfer receive under-qty | Shortfall silently lost | Restore shortfall to source + `transfer_shortfall_return` movement + audit |
| Transfer receive retry | Outer status threw on already-received | Idempotent early return |
| Adjustments / GRN | Ledger + approval threshold | Reused |
| Online restock decision | Could flip / re-request noise | Terminal `restock_decision` + row lock |
| Refund cap | Summed before order lock | Sum posted refunds **after** `lockForUpdate` |
| POS cash sale / return | POS-DEV-1 hardened | Reused; no hardware claim |
| Shared MySQL fixtures | Risk if misused | Tests use `RefreshDatabase` only |

---

## Implemented / reused

**Reused:** `ReservationService`, `BalanceService`, `MovementLedger`, `AdjustmentService`, `GoodsReceiptService`, `PosSaleService` / `PosCartService` / `PosReturnService` / `PosReceiptBuilder`, POS-DEV-1 cash-only settle, StaffRole `inventory.*` / `pos.*`.

**Hardened this checkpoint:**
1. `TransferService::receive` — shortfall restore to source; receive audit; idempotent when already received  
2. `ReturnService::decideRestock` — terminal decision; locked row; same-decision replay OK; flip → `restock_decision_locked`  
3. `RefundService::execute` — refund total check inside order lock (BDT)  
4. `ReservationService::reserve` — in-txn idempotency + unique race recovery  

---

## Files

| Path | Role |
| --- | --- |
| `backend/app/Services/Inventory/TransferService.php` | Under-receive + audit + idempotent receive |
| `backend/app/Services/Inventory/ReservationService.php` | Reserve race hardening |
| `backend/app/Services/Returns/ReturnService.php` | Restock decision lock |
| `backend/app/Services/Returns/RefundService.php` | Locked refund cap |
| `backend/tests/Feature/Api/V1/Inventory/OpsFinalHardeningTest.php` | Focused OPS-FINAL tests |
| `docs/roadmap/ops-final-report.md` | This report |

---

## Tests

| Suite | Result | Exit |
| --- | --- | --- |
| `OpsFinalHardeningTest` (5) | **passed** (25 assertions) | **0** |
| `InventoryConcurrencyTest` (5) | **passed** | **0** |
| `ProcurementAndStockTest` (6) | **passed** | **0** |
| `PosDev1SafetyTest` (4) | **passed** | **0** |

**20 passed / 111 assertions** in combined focused run. Full regression / browser / device: **not run**.

---

## Operations acceptance matrix

| Capability | Code | Auto | Browser | Hardware / prod concurrency | Notes |
| --- | --- | --- | --- | --- | --- |
| Warehouse ATS / available qty | **COMPLETE** | **PASS** | NOT RUN | UNVERIFIED (multi-worker MySQL) | Row locks; SQLite tests sequential |
| Reservations (no oversell / no dup) | **COMPLETE** | **PASS** | NOT RUN | UNVERIFIED | Idempotency keys + unique |
| Transfer ship / receive | **COMPLETE** | **PASS** | NOT RUN | UNVERIFIED | Shortfall restored |
| Transfer / adj / GRN audit trail | **COMPLETE** | **PASS** | NOT RUN | N/A | Ledger + AuditEvent |
| Negative available prevention | **COMPLETE** | **PASS** | NOT RUN | UNVERIFIED | `assertAvailable` |
| Cancel → release reservation | **COMPLETE** | **PASS** (prior + release idempotent) | NOT RUN | UNVERIFIED | Release no double restore |
| Online return restock | **COMPLETE** | **PASS** | NOT RUN | UNVERIFIED | Decision locked; adj idempotent |
| Refund money path (BDT) | **COMPLETE** | **PASS** | NOT RUN | UNVERIFIED | Cap after order lock |
| POS cash sale / idempotent deduct | **COMPLETE** | **PASS** (POS-DEV-1) | NOT RUN | **Hardware UNVERIFIED** | Shared inventory |
| POS return / restock | **COMPLETE** | **PASS** (prior F1.3/POS-DEV-1) | NOT RUN | Hardware UNVERIFIED | Sale-locked qty |
| POS receipt integrity | **COMPLETE** | **PASS** (POS-DEV-1) | NOT RUN | Printer UNVERIFIED | No customer PII |
| Card/wallet / drawer / scanner | Explicit unavailable | N/A | N/A | **UNVERIFIED / N/A** | Cash-only settle by design |
| RBAC inventory / POS | **COMPLETE** | **PASS** | NOT RUN | N/A | Customer forbidden |
| Queue workers / expireDue soak | Present | Partial | NOT RUN | **Ops requirement** | See blockers |
| Shared MySQL isolation | N/A | **PASS** (RefreshDatabase) | N/A | N/A | No shared DB mutations this checkpoint |

---

## Remaining blockers (separately classified)

1. **POS-HW-1** — physical till, printer, cash drawer, barcode scanner certification (do not claim PASS)  
2. **Browser E2E** — Admin warehouse transfer/receive/adjust and POS terminal journeys  
3. **Production concurrency** — multi-process MySQL last-unit soak under real load / queue workers  
4. **Queue worker ops** — `ReservationService::expireDue` and inventory event consumers in staging  
5. Soft POS cart hold until checkout (documented POS-DEV-1; checkout lock still prevents double deduct)  
6. Unrelated launch blockers (PAY-LIVE, SHIP-LIVE, AI-LIVE, CRM live) unchanged  

---

## Acceptance checklist

- [x] No overselling / duplicate deductions in tested scenarios  
- [x] Warehouse ops leave auditable movements  
- [x] POS and online share inventory rules  
- [x] Refund/return paths do not double-restore stock (tested)  
- [x] Staff/customer cannot bypass warehouse/POS permissions (tested)  
- [x] Shared MySQL business data untouched  
- [x] Hardware / production concurrency separately classified — **not PASS**  

**OPS-FINAL:** **PASS** (focused) · **Public launch: NOT READY**

## STOP

OPS-FINAL complete.
