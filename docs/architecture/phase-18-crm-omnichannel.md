# Phase 18 — Customer CRM, Support & Omnichannel Backend

**Date:** 2026-11-16  
**STOP after this phase.**

## Rules

| Rule | Implementation |
|------|----------------|
| Consent & provider policies | `ConsentService` gates outbound WhatsApp/Messenger/Instagram |
| Data access permissions | `crm.view` / `crm.manage` / `tickets.manage` / `kb.manage` on `StaffRole` |
| Never claim delivered without confirmation | Website → `recorded`; `Delivered` only if `supportsDeliveryReceipts()` |
| Idempotent webhooks | `channel_webhook_events.idempotency_key` |
| Human escalation always available | Ticket escalate + conversation handoff → `human_only` |
| Channel feature parity not assumed | Per-channel `capabilities` in config + adapter |

## Modules

1. **Profiles / lifecycle** — `CustomerProfileService` (`lead|active|at_risk|churned|vip`)
2. **Customer 360** — orders, tickets, conversations, returns, consents, segments
3. **Consent** — append-only `consent_records`
4. **Segmentation** — dynamic rules + manual members
5. **Tickets** — create, assign, escalate, reply, resolve/close
6. **Conversations** — website chat + channel adapters
7. **Messages** — `crm_messages` with delivery statuses
8. **Website chat** — first-party adapter
9. **Knowledge base** — `kb_categories` / `kb_articles`
10. **AI suggestions** — sandbox composer from KB
11. **AI approval** — `automatic` / `approval_required` / `human_only`
12. **Handoff** — forces `human_only`
13. **Audit** — `conversation_audit_logs`
14. **Analytics** — `crm_analytics_events`

## Channels

| Channel | Default | Notes |
|---------|---------|-------|
| website | available | Local recording; no fake delivery |
| whatsapp / messenger / instagram | unavailable | Credentials + real adapter required; refuse send |

## Key APIs

- `POST /api/v1/webhooks/channels/{channel}`
- `POST /api/v1/tickets`, staff assign/escalate/resolve
- `POST /api/v1/conversations`, messages, AI approve/reject, handoff
- `GET /api/v1/staff/crm/customers/{user}/360`
- `GET /api/v1/kb/search`

## Config

`shopmind.crm.*` — see `backend/docs/crm-omnichannel-configuration.md`

## Verification (2026-11-16)

| Check | Result |
|-------|--------|
| Migrate | `2026_11_16_051600_enhance_crm_omnichannel_phase_18` applied |
| Feature tests | `CrmOmnichannelTest` — 8 passed (360, consent, segments, tickets/escalation, AI approval + handoff, webhook idempotency, WhatsApp consent+unavailable, KB, RBAC) |
| Full suite | **74 passed (443 assertions)** |
| Config docs | `backend/docs/crm-omnichannel-configuration.md` |
| OpenAPI | `backend/docs/openapi-crm-omnichannel.yaml` |

**Phase 18 complete. Stop here — do not start Phase 19+.**
