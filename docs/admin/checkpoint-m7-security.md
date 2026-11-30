# Checkpoint M7 — Security Verification

## Enforced Controls Verified
1. **RBAC & Default-Deny Backend Authorization**:
   - `User::hasPermission()` checks both `StaffRole` enum and DB `roles.permissions` (`RbacSeeder` seeds all canonical permissions).
   - Multi-permission middleware (`EnsureStaff` OR syntax) preserves least privilege without weakening gates.
   - `support` / `customer` / non-privileged staff rejected (`403`) on `analytics.export`, `settings.manage`, `ai.manage`, `ai.view`, `users.suspend`.
2. **Privilege Escalation & Last-Admin Protection**:
   - `RbacAdminController` blocks assigning permissions not held by the actor (`403`), locks `admin` system role permissions (`422`), and prevents deletion of system or in-use roles (`422`).
   - `StaffUserController` blocks self-role modification (`422`), self-suspension (`403`), non-admin invitation/assignment of `admin` (`403`), and demoting or suspending the last active administrator (`422`).
3. **Secret & PII Masking**:
   - `GET /staff/ai/config` never returns `openai.api_key` or `meilisearch.key`.
   - `StaffUserController` masks emails in staff lists/teams without `users.suspend` and never returns `password` hashes or tokens.
   - `AuditLogPage` redacts sensitive keys (`secret`, `token`, `password`, `hash`, `key`) in diff inspection.
   - Webhook signing secrets & API credentials are hashed at rest and shown once on creation/rotation only.
4. **Input Validation & Redirect / Consent Safety**:
   - `SeoService` rejects external URL schemes (`https://`, `//`, `javascript:`) and multi-hop redirect loops (`422`).
   - `RewardsController::markAbandonedCartRecovery` blocks `422` without active `marketing_email` consent (`granted`).
   - `CmsMediaLibraryService` prevents deleting media actively referenced by published CMS pages/sections/articles/global sections (`422`).
5. **Security Regression Suite**:
   - `Phase29SecurityHardeningTest` (6/6 passed), `GovernancePhase27Test` (5/5 passed), `M7PlatformOperationsTest` (5/5 passed, 71 assertions).
