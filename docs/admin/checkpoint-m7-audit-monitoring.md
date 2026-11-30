# Checkpoint M7 — Audit Logs & Operational Monitoring

## Immutable Audit Trail (`AuditAdminController.php`, `AuditEvent.php`)
- `AuditEvent` defines `actor()` (`BelongsTo(User::class, 'actor_user_id')`), and `GET /api/v1/staff/audit-events` supports server pagination, `q` search across `action`/`subject_type`/`subject_id`, `action`, `subject_type`, `actor_user_id`, and `from`/`to` date filters, returning `meta.immutable = true`.
- Audited M7 actions include: CSV analytics exports, rewards config updates, gift card deactivation, consent-verified abandoned cart recovery queuing, AI config toggles, AI incident resolution, RBAC role mutations, staff edits/invitations/suspensions, settings/flag updates and rollbacks, webhook updates/secret rotation/deletion, and media/SEO changes.
- **Admin UI (`AuditLogPage` in `SecuritySettingsPages.tsx`)**: Searchable/filterable DataTable with actor attribution, IP column, and an Inspection Drawer (`getAuditEvent`) that masks keys matching `/secret|token|password|hash|key/i` before displaying `before`/`after` payloads.

## Verifiable System Health & Integrations Monitoring
- **System Health (`GET /api/v1/staff/system-health`, `SystemHealthPage.tsx`)**: Runs real database (`select 1`), cache (`Cache::put`/`get`), public storage writability, `jobs` / `failed_jobs`, `webhook_deliveries` failed count, mail/SMS/WhatsApp transport flags, currency, and timezone probes.
- **Webhooks & Integration Events (`WebhooksPage`, `IntegrationsPage`)**: Full webhook CRUD + pause/enable (`PATCH /staff/webhooks/{webhook}`), signing secret rotation (`POST /staff/webhooks/{webhook}/rotate-secret` shown once), deletion, and failed delivery retry queuing (`POST /staff/webhook-deliveries/{delivery}/retry`).
