# CRM-LIVE — Social Messaging Provider Verification Readiness

**Date:** 2026-11-23  
**Mode:** Mocked HTTP + webhook fixtures only; no real Meta/WhatsApp/IG sends; no live Automatic AI; no `.env` edits; no shared MySQL mutations; no deploy/commit  
**Public launch:** **NOT READY**

---

## Verdict: **PASS** (mocked readiness)

WhatsApp Cloud, Messenger, and Instagram messaging contracts verify under mocked transport. Invalid/replayed webhooks fail safely. Duplicate deliveries do not create duplicate CRM messages. Consent, messaging-window, RBAC, AI modes, and token redaction hold. **LIVE_VERIFIED is not claimed** — no witnessed authorized provider evidence.

---

## Channel readiness matrix

| Channel | Official API | Adapter | Readiness states | Live delivery |
| --- | --- | --- | --- | --- |
| Website | First-party | Ready | MOCKED | N/A (local recorded) |
| WhatsApp Cloud | Meta Graph | Ready (OMNI-1) | MOCKED → CONFIGURED → AUTHORIZED; **LIVE_VERIFIED=false** | **BLOCKED** until authorized + evidence |
| Messenger | Meta Send API | Ready | Same ladder; **LIVE_VERIFIED=false** | **BLOCKED** |
| Instagram Messaging | Meta | Ready | Same ladder; **LIVE_VERIFIED=false** | **BLOCKED** |
| LinkedIn | No general 1:1 DM for this product | Restricted | UNAVAILABLE | Unsupported |
| TikTok | No ShopMind official DM API | Restricted | UNAVAILABLE | Unsupported |

States never auto-promote to LIVE_VERIFIED (`config live_verified => false`; readiness service hard-codes claim false).

---

## Implemented / reused security controls

**Reused (OMNI-1 / CRM):** Meta hub challenge; `X-Hub-Signature-256` HMAC; webhook timestamp freshness; webhook + outbound idempotency; consent purposes; AI modes (`automatic` / `approval_required` / `human_only`); `CRM_LIVE_AUTO_REPLIES_AUTHORIZED` gate; staff RBAC (`crm.view` / send); conversation audit trails; mock-by-default `SocialHttpClient`.

**CRM-LIVE additions:**
1. `CrmChannelReadinessService` — MOCKED / CONFIGURED / AUTHORIZED / LIVE_VERIFIED ladder + onboarding checklist (no tokens).
2. `MessagingWindowGuard` — 24h free-form window; live-strict when mock off + sends authorized; expired inbound always blocked.
3. Webhook signature checked **before** idempotency short-circuit (forged replay → 401).
4. Recursive response sanitization (tokens / secrets / email / phone → `[redacted]`).
5. Admin Inbox readiness strip (`fetchCrmChannelReadiness`) — states only, secrets note.
6. Focused `CrmLiveVerificationTest` fixtures (success, rejection, timeout, duplicate, invalid signature, unauthorized live, consent, window, AI auto block).

---

## Files changed

**Backend:** `CrmChannelReadinessService.php`, `CrmChannelReadinessController.php`, `MessagingWindowGuard.php`, `MessageService.php`, `ChannelWebhookService.php`, `ChannelProviderManager.php`, `SocialHttpClient.php`, `config/shopmind.php` (messaging window + live_verified false), `CrmLiveVerificationTest.php`, `Omni1ProviderAdapterTest.php` (IG inbound / readiness asserts)

**Admin:** `services/crm.ts` (`fetchCrmChannelReadiness`), `features/crm/InboxPage.tsx` (readiness strip)

**Docs:** `docs/roadmap/crm-live-final-report.md`

---

## Tests

| Suite | Result | Exit |
| --- | --- | --- |
| `CrmLiveVerificationTest` + `Omni1ProviderAdapterTest` + `CrmOmnichannelTest` | **23 tests, 165 assertions OK** | **0** |

No real social API sockets. Full regression: **not run**.

---

## Mock vs live status

| Mode | Status |
| --- | --- |
| Mock transport (default) | **PASS** — no network |
| Authorized + `Http::fake` contracts | **PASS** |
| Real WA / Messenger / IG delivery | **UNVERIFIED / BLOCKED** |
| LIVE_VERIFIED claim | **false** |
| Live Automatic AI social replies | **BLOCKED** (`CRM_LIVE_AUTO_REPLIES_AUTHORIZED=false`) |

---

## Provider permissions & HTTPS blockers

1. Meta Business verification + App Review (WhatsApp / `pages_messaging` / Instagram messaging permissions)
2. Public **HTTPS** `APP_URL` webhook registration + hub verify tokens
3. Server-only env credentials (never Admin UI / `NEXT_PUBLIC_*`)
4. Flip `CRM_MOCK_TRANSPORT=false` + `CRM_LIVE_SENDS_AUTHORIZED=true` only after sandbox send/receive proof
5. Keep auto-replies unauthorized until separate product sign-off
6. LinkedIn / TikTok remain unsupported (provider restriction)

**Public launch: NOT READY**

---

## STOP

CRM-LIVE complete. Do not start the next checkpoint unless requested.
