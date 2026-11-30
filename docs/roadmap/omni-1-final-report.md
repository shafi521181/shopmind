# OMNI-1 — Omnichannel Provider Adapter Foundation

**Date:** 2026-11-23  
**Mode:** Live-capable Meta adapters with **mock Graph transport default**; no real social API calls in tests; no `.env` edits; no deploy/commit  
**Public launch:** **NOT READY**

---

## Verdict: **PASS**

WhatsApp Cloud, Facebook Messenger, and Instagram Messaging adapters are implemented with webhook HMAC + replay window, inbound normalization into the unified inbox, and mocked outbound send contracts. LinkedIn/TikTok remain explicitly unavailable. Live Automatic AI replies on social stay blocked. **Real provider delivery is UNVERIFIED.**

---

## Provider capability matrix

| Channel | Official 1:1 messaging | Adapter | Inbound webhook | Outbound | Status |
| --- | --- | --- | --- | --- | --- |
| Website | First-party | `WebsiteChannelProvider` | Sanctum / signed sandbox | Local `recorded` | READY |
| WhatsApp Business | Cloud API (Meta) | `WhatsAppCloudProvider` | Hub verify + `X-Hub-Signature-256` | Text / template shape (mock default) | Adapter READY; live UNVERIFIED |
| Facebook Messenger | Send API (Meta) | `MessengerProvider` | Same Meta hub/HMAC | RESPONSE text (mock default) | Adapter READY; live UNVERIFIED |
| Instagram Messaging | Messaging API (Meta) | `InstagramMessagingProvider` | Same | Text DM (mock default; prod windows apply) | Adapter READY; live UNVERIFIED |
| LinkedIn | No general consumer DM API for this product | `RestrictedChannelProvider` | N/A | N/A | UNAVAILABLE |
| TikTok | No ShopMind official DM adapter | `RestrictedChannelProvider` | N/A | N/A | UNAVAILABLE |

Unsupported examples (documented in config): WA broadcast without template; IG feed-as-DM; LinkedIn/TikTok 1:1 messaging.

---

## Implemented / reused

**Reused:** conversations, messages, consent purposes, AI modes (`automatic` / `approval_required` / `human_only`), webhook idempotency table, staff RBAC, audit/analytics hooks, website provider.

**Added:**
1. `SocialHttpClient` — mock by default; live only when `CRM_LIVE_SENDS_AUTHORIZED` and `CRM_MOCK_TRANSPORT=false`.
2. WA / Messenger / IG adapters — parse inbound, delivery status updates, outbound mapping.
3. Meta hub GET challenge + HMAC signature + timestamp freshness.
4. Manager resolves real adapters when channel enabled + credentials; otherwise `UnavailableLiveChannelProvider` (keeps prior 503 contracts).
5. Social Automatic AI auto-send blocked unless `CRM_LIVE_AUTO_REPLIES_AUTHORIZED`.
6. Staff readiness `GET /staff/crm/channels/readiness` (no tokens).

---

## Files (primary)

**Backend:** `SocialHttpClient`, `WhatsAppCloudProvider`, `MessengerProvider`, `InstagramMessagingProvider`, `RestrictedChannelProvider`, `VerifiesMetaSignatures`; updated `ChannelProviderManager`, `ChannelWebhookController`, `AiReplyService`, `shopmind.crm`, routes; `CrmChannelReadinessController`; `Omni1ProviderAdapterTest`; `docs/crm-omnichannel-configuration.md`

**Docs:** `docs/roadmap/omni-1-final-report.md`

---

## Tests

| Suite | Result | Exit |
| --- | --- | --- |
| `Omni1ProviderAdapterTest` (9) | **50 assertions passed** | **0** |
| `CrmOmnichannelTest` (8) | **passed** | **0** |

No real Meta/WhatsApp/IG HTTP. Full regression: **not run**.

---

## Mock vs live

| Mode | Status |
| --- | --- |
| Mock transport (default) | **PASS** — no sockets |
| Live HTTP client (authorized + faked) | **PASS** (contract-shaped) |
| Real provider delivery | **UNVERIFIED** |

---

## Onboarding / live verification blockers

1. Meta Business verification + app review (WA / Messenger / IG permissions)
2. Public HTTPS `APP_URL` webhook endpoints + verify tokens
3. Server env credentials (never Admin UI): access tokens, app secrets, phone/page/IG ids
4. Set `CRM_MOCK_TRANSPORT=false` and `CRM_LIVE_SENDS_AUTHORIZED=true` only after sandbox send/receive proof
5. Keep `CRM_LIVE_AUTO_REPLIES_AUTHORIZED=false` unless product signs off Automatic social replies
6. LinkedIn/TikTok remain unavailable by provider restriction

**Public launch: NOT READY**
