# ABANDON-1.1 — Storefront Cart Recovery Experience

**Date:** 2026-11-23  
**Mode:** Uses ABANDON-1 recovery APIs; no SMTP; no `.env` edits; no shared MySQL mutations; no deploy/commit  
**Public launch:** **NOT READY**

---

## Verdict: **PASS**

Customer-facing `/cart/recover` restores eligible bags via the existing redeem contract, with live catalog revalidation, clear failure states, merge-safe adoption, and Continue to Checkout — without changing sender or checkout architecture.

---

## Recovery UX implemented

1. **Landing** — `/cart/recover?token=…` (noindex), ShopMind serif/surface styling, Suspense-wrapped client view.
2. **Token validation** — `POST /api/v1/cart/recover` with distinct codes: invalid / expired / used / revoked / converted / unavailable / empty / forbidden.
3. **Restore** — consumes single-use token; sets `recovery_clicked_at` (attribution); returns sanitized cart + `X-Cart-Token` (no email/user PII).
4. **Revalidation** — `CartRecoverySanitizer` drops unavailable variants/products, clamps stock when balances exist, refreshes live unit prices.
5. **Partial recovery** — UI lists removed/adjusted lines; empty bag → clear empty state.
6. **Overwrite safety** — if current bag has items, confirm merge first; server merges into current guest/user cart (no blind replace). Cross-account restore → 403.
7. **Checkout** — CTA to `/checkout`; payment/shipping unchanged; live prices/stock still enforced at checkout.
8. **Merge** — authenticated `CartService::resolve` / merge path preserved; guest merge via current `X-Cart-Token`.

---

## Files (primary)

**Backend:** `CartRecoverySanitizer`; enhanced `CartRecoveryTokenService::inspect`, `AbandonedCartRecoveryService::redeem`, `CartRecoveryController`.

**Storefront:** `app/(storefront)/cart/recover/page.tsx`, `CartRecoveryView.tsx`, `recovery-states.ts`, `liveRecoverCart` in `cart-api.ts`.

**Tests:** `Abandon11RecoveryExperienceTest.php`, `recovery-states.test.ts`; Abandon1 redeem assertions updated for 410 used.

**Docs:** `docs/roadmap/abandon-1-1-final-report.md`

---

## Tests

| Suite | Result | Exit |
| --- | --- | --- |
| `Abandon11RecoveryExperienceTest` (6) | **passed** | **0** |
| `Abandon1RecoveryTest` (10) | **passed** | **0** |
| `recovery-states.test.ts` (2) | **passed** | **0** |

Combined backend filter: **16 passed (75 assertions)**. Browser E2E: **not run**. Full regression: **not run**.

---

## Token / cart security verification

| Check | Result |
| --- | --- |
| Valid token restores only that cart’s eligible lines | **PASS** |
| Expired / used / converted fail safely (410 + code) | **PASS** |
| Forged token → 404 | **PASS** |
| Other signed-in user → 403 forbidden | **PASS** |
| Response omits email / user identity | **PASS** |
| Guest bag with items merges (no silent overwrite) | **PASS** |
| Click attribution without fake `recovered` conversion | **PASS** |

---

## Remaining blockers

1. Real SMTP delivery still UNVERIFIED (ABANDON-1 / L6)
2. Browser E2E of email link → recover → checkout not run
3. Production HTTPS + queue/workers for scheduled sender
4. Launch path still blocked on PAY/SHIP/AI/CRM/REL-FINAL

---

## Acceptance matrix

| Criterion | Result |
| --- | --- |
| Valid link restores eligible contents | **PASS** |
| Invalid/expired/used fail safely | **PASS** |
| No cross-account cart access | **PASS** |
| Current catalog prices/stock rules | **PASS** |
| Cannot bypass checkout validation | **PASS** |
| Cart/payment flows unchanged | **PASS** |

**Checkpoint:** **PASS**  
**Public launch:** **NOT READY**
