# MAIL-LIVE — SMTP & Email Delivery Verification Readiness

**Date:** 2026-11-23  
**Mode:** Mock/log transport default; no real SMTP; no `.env` edits; no shared MySQL mutations; no deploy/commit  
**Public launch:** **NOT READY**

---

## Verdict: **PASS** (mocked readiness)

Transactional, CRM campaign, and abandoned-cart recovery mail flows remain separated. Campaign and recovery pass mocked delivery with consent, suppression, and idempotency. Live SMTP stays **BLOCKED** until credentials + multi-flag authorization. **LIVE_VERIFIED is not claimed.**

---

## Mail readiness matrix

| Stream | Consent | Default transport | Readiness ladder | Live delivery |
| --- | --- | --- | --- | --- |
| Transactional (`CustomerNotifier`) | Not marketing | log | **MOCKED** | BLOCKED / log-only |
| CRM campaigns | `marketing_email` + suppressions | mock | MOCKED → CONFIGURED → AUTHORIZED; **LIVE_VERIFIED=false** | BLOCKED |
| Abandoned cart recovery | `marketing_email` + convert/empty/expire | mock | Same ladder; **LIVE_VERIFIED=false** | BLOCKED |

SMTP live path requires: stream `transport=smtp` + stream live auth + `MAIL_LIVE_SENDS_AUTHORIZED` + non-log mailer with host/From.

---

## Implemented / reused

**Reused:** Laravel Mail config, campaign/abandon jobs (`ShouldBeUnique` + backoff), `CrmCampaignService` consent re-check, unsubscribe + `crm_email_suppressions`, `cart_recovery_sends` idempotency, notification templates/logs, queue workers config.

**MAIL-LIVE added:**
1. `SafeMailTransport` — shared mock gate, recipient/subject/body/From validation, bounded SMTP retry/classification, hashed recipient logs.
2. `MailMessageValidator` — invalid recipient/subject/sender → DomainException.
3. `MailReadinessService` + `GET /staff/mail/readiness` — MOCKED/CONFIGURED/AUTHORIZED/LIVE_VERIFIED (never auto LIVE_VERIFIED).
4. Campaign/abandon transports delegate to SafeMailTransport.
5. `CustomerNotifier` — transactional category; log uses `recipient_hash`; payload secrets redacted.
6. Bounce/complaint ESP webhooks: **not implemented** (no provider contract); suppression reasons remain for manual/ops.
7. Admin Notifications page mail readiness strip.
8. Ops checklist: SMTP mailbox, SPF/DKIM/DMARC, queues, authorized test delivery.

---

## Files changed

**Backend:** `config/shopmind.php` (`mail`), `SafeMailTransport`, `MailMessageValidator`, `MailReadinessService`, `MailReadinessController`, `CrmCampaignMailTransport`, `AbandonedCartMailTransport`, `CustomerNotifier`, `routes/api.php`, `MailLiveVerificationTest.php`

**Admin:** `governance.ts` (`fetchMailReadiness`), `SystemSettingsPages.tsx` (Notifications readiness)

**Docs:** `docs/roadmap/mail-live-final-report.md`

---

## Tests

| Suite | Result | Exit |
| --- | --- | --- |
| `MailLiveVerificationTest` | **8 tests OK** | **0** |
| `CrmCampaignSendingTest` + `Abandon1RecoveryTest` + MailLive | **23 tests, 116 assertions OK** | **0** |

No real SMTP. Full regression: **not run**.

---

## Mock vs live delivery

| Mode | Status |
| --- | --- |
| Mock / log (default) | **PASS** — no SMTP sockets |
| Authorized SMTP (gated) | Wired; **UNVERIFIED** |
| LIVE_VERIFIED claim | **false** |
| Bounce webhooks | **NOT IMPLEMENTED** |

---

## SMTP / DNS / queue blockers

1. Production `MAIL_*` credentials + `MAIL_MAILER=smtp`
2. `MAIL_LIVE_SENDS_AUTHORIZED` + campaign/abandon stream auth flags
3. SPF / DKIM / DMARC DNS (ops; not verified in-app)
4. Queue workers (`database`/`redis`, not `sync` for volume)
5. HTTPS `APP_URL` for signed unsubscribe / recovery links
6. Witnessed sandbox mailbox proof before any LIVE_VERIFIED claim

**Public launch: NOT READY**

---

## STOP

MAIL-LIVE complete. Do not start the next checkpoint unless requested.
