# POS-HW-1 — POS Hardware Integration & Acceptance Readiness

**Date:** 2026-11-23  
**Mode:** Simulated hardware acceptance; no physical devices; no `.env` edits; no shared MySQL mutations/migrations; no deploy/commit  
**Public launch:** **NOT READY**

---

## Verdict: **PASS** (software + simulated)

Existing POS sale/return/receipt/stock rules preserved. Keyboard-wedge barcode path, 58/80mm printer-safe layout, and browser-print fallback are **SOFTWARE_VERIFIED** / **SIMULATED_VERIFIED**. Direct ESC/POS USB/Bluetooth and cash-drawer kick remain **BLOCKED**. **PHYSICAL_VERIFIED is not claimed.**

---

## POS software / hardware readiness matrix

| Capability | Status | Notes |
| --- | --- | --- |
| Keyboard-wedge barcode scanner | **SOFTWARE_VERIFIED** | Focused search + Enter → exact SKU/barcode lookup (no WebUSB/BT) |
| Barcode → variant mapping | **SOFTWARE_VERIFIED** | Unknown / ambiguous / inactive rejected; OOS blocked at add |
| Receipt browser print | **SOFTWARE_VERIFIED** | `window.print` isolates `.pos-receipt` |
| Receipt text layout 58/80mm | **SIMULATED_VERIFIED** | Plain-text generator; not a device driver |
| Direct ESC/POS printer | **BLOCKED** | No adapter implemented |
| Cash drawer kick | **BLOCKED** | Separate from print; simulation only (`drawer_opened=false`) |
| Device models / drivers / OS | **UNKNOWN** | Until lab supplies |
| Physical lab acceptance | **BLOCKED** | Not witnessed |

---

## Implemented adapters & fallbacks

**Reused:** `PosSaleService`, `PosCartService`, `PosReturnService`, `PosReceiptBuilder`, Admin terminal (Enter scan), shared inventory reservations, cash-only settle, RBAC (`pos.operate` / `pos.manage`).

**POS-HW-1 added:**
1. Hardened `lookupSku` — empty / not found / ambiguous / inactive codes.
2. `PosReceiptTextLayout` — 58mm (32 cols) / 80mm (42 cols) printer-safe text.
3. Receipt present includes `paper_width_mm`, `print_channel=browser_print`, `escpos_adapter=false`, `printer_layout`.
4. `PosHardwareReadinessService` + `GET /staff/pos/hardware/readiness`.
5. Simulated cash-drawer pulse (`POST …/cash-drawer/simulate`) — never claims physical open.
6. Admin readiness strip + paper-width CSS / print fallback.

**Not claimed:** Direct USB/Bluetooth HID APIs, ESC/POS byte streams to ports, automatic drawer kick on sale.

---

## Files changed

**Backend:** `shopmind.php` (`pos.hardware`), `PosCartService`, `PosReceiptBuilder`, `PosReceiptTextLayout`, `PosHardwareReadinessService`, `PosHardwareController`, `PosCartController`, routes, `PosHw1HardwareTest.php`

**Admin:** `pos.ts`, `PosLayout.tsx`, `ReceiptView.tsx`, `printReceipt.ts`, `PosTerminalPage.tsx`, `PosPages.tsx`, `index.css`

**Docs:** `docs/roadmap/pos-hw-1-final-report.md`

---

## Tests

| Suite | Result | Exit |
| --- | --- | --- |
| `PosHw1HardwareTest` | **6 tests, 62 assertions OK** | **0** |
| `PosDev1SafetyTest` (re-run) | **passed** | **0** |

Coverage: readiness matrix; unknown/ambiguous/inactive/OOS barcodes; duplicate scan qty; idempotent checkout; 58/80 layout; drawer simulation; RBAC. Physical devices: **not run**.

---

## Simulated vs physical acceptance

| Mode | Status |
| --- | --- |
| SOFTWARE_VERIFIED (wedge + mapping + browser print) | **PASS** |
| SIMULATED_VERIFIED (text layout + drawer simulate) | **PASS** |
| PHYSICAL_VERIFIED | **false / BLOCKED** |
| Device models / drivers | **UNKNOWN** |

### Physical checklist (pending lab)

Scanner ID → barcode scan → unknown/inactive/OOS safety → 58/80 print alignment → printer reconnect/reprint → drawer (if adapter) → sale/return/reprint → stock/cash reconcile → only then PHYSICAL_VERIFIED.

---

## Remaining device / driver blockers

1. No supplied scanner/printer/drawer models  
2. No ESC/POS or cash-drawer adapters  
3. Browser/OS matrix UNKNOWN  
4. Soft cart hold until checkout (unchanged from POS-DEV-1)  
5. Card/wallet counter tenders still unavailable  

**POS-HW-1: PASS** (software/simulated) · Physical **BLOCKED** · **Public launch: NOT READY**

---

## STOP

POS-HW-1 complete. Do not start the next checkpoint unless requested.
