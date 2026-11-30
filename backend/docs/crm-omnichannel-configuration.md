# CRM & Omnichannel Configuration

## Defaults

```env
CRM_DEFAULT_AI_MODE=approval_required
CRM_TICKET_SLA_HOURS=24
CRM_MOCK_TRANSPORT=true
CRM_LIVE_SENDS_AUTHORIZED=false
CRM_LIVE_AUTO_REPLIES_AUTHORIZED=false
WEBSITE_CHAT_WEBHOOK_SECRET=website-webhook-secret
WHATSAPP_ENABLED=false
MESSENGER_ENABLED=false
INSTAGRAM_ENABLED=false
```

## AI reply modes

| Mode | Behavior |
|------|----------|
| `automatic` | Auto-send only when confidence ≥ `max_confidence_auto_send` |
| `approval_required` | Agent must approve/reject (default) |
| `human_only` | No AI suggestions; handoff sets this |

Sandbox AI suggestions are labeled and are **not** a live LLM until a real provider is wired.

## Channels

- **website** — first-party; delivery status is `recorded` (not `delivered`).
- **whatsapp / messenger / instagram** — OMNI-1 adapters present. Require `*_ENABLED=true` + credentials. Default `CRM_MOCK_TRANSPORT=true` (no live Graph HTTP). Live sends also need `CRM_LIVE_SENDS_AUTHORIZED=true`. Outbound requires customer consent for that channel purpose. Until enabled/credentials exist, manager returns `channel_unavailable` (HTTP 503).
- **linkedin / tiktok** — explicitly unavailable (no official 1:1 messaging adapter).

## Webhooks

`GET|POST /api/v1/webhooks/channels/{channel}`  
- GET: Meta `hub.challenge` verification when verify token matches.  
- POST: HMAC `X-Hub-Signature-256` + timestamp freshness; duplicate idempotency keys are no-ops after first process.

## Live send / auto-reply gates

| Flag | Default | Meaning |
|------|---------|---------|
| `CRM_MOCK_TRANSPORT` | `true` | SocialHttpClient never opens sockets |
| `CRM_LIVE_SENDS_AUTHORIZED` | `false` | Required (with mock=false) for real Graph sends |
| `CRM_LIVE_AUTO_REPLIES_AUTHORIZED` | `false` | Social Automatic mode never auto-sends until set |

Staff readiness (no secrets): `GET /api/v1/staff/crm/channels/readiness` (`crm.view`).

## Permissions

| Permission | Roles |
|------------|-------|
| `tickets.manage` | Support, Manager, Admin |
| `crm.view` | Support, Manager, Admin |
| `crm.manage` | Manager, Admin |
| `kb.manage` | Support, Manager, Admin |
