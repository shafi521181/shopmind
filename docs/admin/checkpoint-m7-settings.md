# Checkpoint M7 — System Settings & Configuration Governance

## Authoritative Configuration Architecture
- Business settings persist in `settings` (`group`, `key`, `value`) via `SettingsAdminController` (`GET/PUT /staff/settings`), guarded by `settings.manage`.
- Every setting or feature-flag update records a `ConfigRevision` snapshot (`before`, `after`) and an immutable `AuditEvent`, enabling deterministic rollback (`POST /staff/config-revisions/{revision}/rollback`).
- Environment secrets (`.env` database credentials, mail passwords, OpenAI/Meilisearch keys, Sanctum/app keys) are strictly excluded from settings APIs and never editable at runtime.

## Admin Settings UI (`admin/src/features/admin/SystemSettingsPages.tsx`)
- **General Store Settings**: Dedicated forms for Store Identity & Contact (`store.name`, `contact_email`, `contact_phone`, `logo_url`, `address`), Order & Inventory Defaults (`inventory.low_stock_threshold`, `inventory.allow_backorders`, `commerce.auto_cancel_unpaid_minutes`, `commerce.invoice_prefix`), and Storefront SEO Defaults (`seo.default_title`, `seo.default_description`, `seo.robots_policy`, `seo.sitemap_enabled`), plus a full persisted key/value DataTable.
- **Localization & Currency**: Bangladesh-first defaults (`BDT` integer minor units, `Asia/Dhaka`, `en`/`bn`) with explicit notice that historical order prices are never rewritten.
- **Privacy Controls**: `SettingsAdminController::privacy()` reads live `privacy.*` flags (`marketing_consent_required`, `data_export_available`, `right_to_erasure_manual`) reflected by interactive checkboxes in `PrivacyPage`.
- **Feature Flags, Retention & Config History**: Interactive toggles, retention policy DataTable, and paginated `ConfigHistoryPage` with rollback confirmation dialogs.
