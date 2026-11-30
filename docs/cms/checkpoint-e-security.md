# Checkpoint E — Security

## RBAC (unchanged system)

| Permission | Builder effect |
|------------|----------------|
| cms.view | Open builder read-only |
| cms.manage | Edit sections, media, reorder, draft save |
| cms.publish | Submit / approve / publish / schedule / rollback |

UI hiding is not authorization — Laravel staff middleware + permission checks remain authoritative.

## Hardening preserved

- CSRF / Sanctum for stateful admin SPA
- CORS allowlist unchanged
- No secrets in `VITE_*`
- Preview tokens required for unpublished content
- Publish allowlist prevents public silent-drop of unknown section types
- Audit logger continues to record CMS mutations via existing services

## Not introduced

- Second permission model
- Bypass for local “make it work” auth disable
- Arbitrary HTML/JS injection in inspector
