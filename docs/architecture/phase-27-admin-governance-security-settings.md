# Phase 27 — Admin Staff, RBAC, Security, Audit & Settings

**Date:** 2026-11-16  
**STOP after this phase.**

## Objective

Enterprise identity, security, and governance admin surfaces for ShopMind AI — staff lifecycle, RBAC, approvals, MFA/sessions, audit, integrations, and system settings.

## Permissions (backend authoritative)

| Area | Permissions |
|------|-------------|
| Staff directory / invites / offboarding | `users.view`, `users.suspend` |
| RBAC builder / settings / integrations | `settings.manage` |
| Security monitoring | `security.view`, `security.manage` |
| Audit explorer | `audit.view` |

Runtime authorization remains **StaffRole default-deny**. DB `roles`/`permissions` are additive scoping records.

## Admin routes

- `/admin/users/*` — staff directory, invitations, teams/depts, roles, matrix, effective perms, access reviews, SoD, approval policies/queue, staff profile
- `/admin/settings/*` — general settings, notifications, locale/currency/tz, retention, privacy, flags, health, config history, MFA, sessions/devices, security events, audit, API credentials, webhooks, integrations

## Backend APIs (selected)

- `GET/PATCH /staff/users`, suspend/activate, invitations (+ public accept)
- `GET/POST /staff/rbac/*`, approval policies/queue (self-approval blocked)
- `GET/POST /staff/security/*` (MFA secrets once; sessions/devices/events)
- `GET /staff/audit-events` (immutable meta)
- `GET/POST /staff/api-credentials`, webhooks, deliveries retry
- `GET/PUT /staff/settings`, flags, templates, retention, privacy, config rollback, system health

## Security rules enforced

- Default deny / least privilege via StaffRole
- Backend middleware + Gate policies mandatory
- API/webhook/MFA secrets never re-exposed after creation
- Sensitive actions audited; config revisions support rollback
- Offboarding suspends account and revokes tokens/sessions
- Maker-checker: `forbid_self_approval` + optional step-up

## Verification

| Check | Result |
|-------|--------|
| Backend `GovernancePhase27Test` | **5 passed** |
| Admin vitest | **19 passed** |
| Admin build | `npm run build` — success |

## Out of scope

Phase 28+ (further platform ops beyond this governance console).
