# Checkpoint M7 — Notifications & Communications

## Channel Readiness & Honesty
- `GET /api/v1/staff/system-health` reports actual runtime configuration status:
  - `mail_mailer` & `mail_configured` (`true` only when default mailer is not `log` and SMTP host is configured).
  - `sms_configured` (`false` when no SMS provider key is present in server config/env).
  - `whatsapp_configured` (`false` when no WhatsApp access token is present in server config/env).
- Test runs and Admin actions never transmit outbound messages to real customers without a configured provider.

## Implemented Interfaces
- **Templates & Delivery Logs (`NotificationTemplatesPage.tsx`)**:
  - Channel readiness KPI cards (`Email`, `SMS`, `WhatsApp`, `Failed webhooks`).
  - Create/edit templates (`code`, `channel`, `locale`, `subject`, `body`) persisted via `PUT /staff/notification-templates` with config revisions and audit events.
  - Server-paginated `GET /staff/notification-logs` displaying `CustomerNotificationLog` status, channel, template, recipient, and failure states.
- **Live Staff Operational Bell (`ProtectedShell` -> `NotificationsPanel.tsx`)**:
  - Replaced static `"Authorization reminder"` placeholder with `GET /api/v1/staff/notifications/my`, aggregating real permission-scoped operational queues (pending inventory adjustments for `inventory.approve`, pending finance approvals for `finance.approve`, open AI incidents for `ai.view`) with clickable queue links.
