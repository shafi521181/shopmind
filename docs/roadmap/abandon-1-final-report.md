# ABANDON-1 — Abandoned Cart Recovery Sender

**Date:** 2026-11-23  
**Mode:** Mock mail transport default; no real SMTP; no `.env` edits; no shared MySQL mutations; no deploy/commit  
**Public launch:** **NOT READY**

---

## Verdict: **PASS**

Eligible abandoned carts queue and deliver recovery messages through a **mock-default** queued email path with consent gates, secure single-purpose tokens, idempotent sends, and conversion/empty/expiry suppression. **Real SMTP delivery remains UNVERIFIED.**

---

## Reused / implemented

**Reused:** `Cart` recovery columns (M7), `ConsentService` / `ConsentRecord` (`marketing_email`), `CustomerNotifier` + notification logs, staff abandoned-cart list/queue UI, checkout conversion path, cart TTL expiry.

**Implemented:**
1. Configurable eligibility — idle hours, max attempts, frequency cap (`shopmind.abandoned_cart`).
2. `AbandonedCartRecoveryService` — queue, deliver, redeem, suppress on convert/empty/expire.
3. `SendAbandonedCartRecoveryJob` — `ShouldBeUnique` + bounded retries; idempotent `cart_recovery_sends`.
4. Mock mail transport — SMTP only when `ABANDONED_CART_MAIL_TRANSPORT=smtp` **and** `ABANDONED_CART_LIVE_SENDS_AUTHORIZED`.
5. Secure recovery tokens — hashed, expiring, single-use; redeem returns only matching `X-Cart-Token`.
6. Guest recovery — checkout-session email + `email_consent_records` (or verified user match).
7. Outcomes — queued / sent / failed / suppressed / recovered (recovered only if link used + converted; no fake order inflation).
8. Admin readiness — `GET/PUT …/abandoned-carts/settings`, send log list; Admin panel transport banner.
9. Scheduler — `commerce:queue-abandoned-cart-recovery` hourly when enabled.

---

## Files (primary)

**Backend:** migration `2026_11_23_140000_abandon1_cart_recovery_sender.php`; models `CartRecoveryToken`, `CartRecoverySend`, `EmailConsentRecord`; services under `App\Services\Commerce\AbandonedCart\*`; job `SendAbandonedCartRecoveryJob`; command `QueueAbandonedCartRecoveryCommand`; controllers `CartRecoveryController`, `AbandonedCartSettingsAdminController`; updates to `RewardsController`, `CheckoutService`, `CartService`, `Cart`, `shopmind.php`, `routes/api.php`, `routes/console.php`, `.env.example`.

**Admin:** `AbandonedCartsPage.tsx`, `marketing.ts` readiness client.

**Tests:** `Abandon1RecoveryTest.php`; M7 recovery assertion → `sent`.

**Docs:** `docs/roadmap/abandon-1-final-report.md`

---

## Tests

| Suite | Result | Exit |
| --- | --- | --- |
| `Abandon1RecoveryTest` (10) | **45 assertions passed** | **0** |
| `M7PlatformOperationsTest` (5) | **71 assertions passed** | **0** |

Coverage: eligibility, consent block/withdraw, scheduling/frequency, suppression on convert, duplicate send idempotency, token security (cart-scoped + single-use), guest consent, mock transport (no `Mail::sent`), admin readiness. Full regression: **not run**.

---

## Consent / suppression verification

| Case | Result |
| --- | --- |
| No `marketing_email` consent | Blocked (422 / not queued) |
| Consent revoked before deliver | Send → `suppressed` |
| Cart converted | Further recovery stopped; tokens revoked |
| Empty / expired cart | Suppressed |
| Guest without authorized consent | Blocked |
| Guest with email consent record | Mock send PASS |

---

## Mock vs live

| Mode | Status |
| --- | --- |
| Mock transport (default) | **PASS** — log channel; no SMTP sockets |
| SMTP (`transport=smtp` + live auth) | Wired; **UNVERIFIED** |
| Real mailbox delivery | **UNVERIFIED** |

---

## Remaining blockers

1. Production SMTP credentials + Redis/queue workers (CRED-0 / L6 / L7)
2. Ops sandbox mailbox proof before `ABANDONED_CART_LIVE_SENDS_AUTHORIZED=true`
3. Storefront `/cart/recover` page UX (API redeem exists; SF page optional polish)
4. Browser E2E of Admin queue → mock send → redeem — not run
5. Parallel launch blockers unchanged: PAY-LIVE-1, SHIP-LIVE-1, AI-LIVE-1, CRM-LIVE, REL-FINAL

---

## Acceptance matrix

| Criterion | Result |
| --- | --- |
| Eligible carts queue recovery safely | **PASS** |
| No consent → no marketing send | **PASS** |
| Converted carts never get later recovery | **PASS** |
| Duplicate jobs cannot duplicate messages | **PASS** |
| Recovery links cannot expose another cart | **PASS** |
| Mock email transport | **PASS** |
| Real SMTP delivery | **UNVERIFIED** |

**Checkpoint:** **PASS** (sandbox/mock scope)  
**Public launch:** **NOT READY**
