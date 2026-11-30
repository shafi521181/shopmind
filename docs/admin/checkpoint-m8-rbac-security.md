# Checkpoint M8 — RBAC & Security Acceptance

## Verified Security Controls (`Phase29SecurityHardeningTest`, `GovernancePhase27Test`, `M7PlatformOperationsTest`, `M8AcceptanceRegressionTest`)
1. **Unauthenticated & Role Boundaries**:
   - Unauthenticated requests to `/staff/*` return `401`; customers receive `403`; Support receives `403` on `settings.manage`, `analytics.export`, `ai.manage`, `catalog.manage`, and `finance.manage` payment overrides.
2. **Bearer Token & Session Version Fix (M8 Defect Fixed)**:
   - Fixed `EnsureAccountIsActive.php:29` (`$request->hasSession() ? $request->session()->get('session_version') : null`) so Sanctum Bearer-token API requests return `200 OK` instead of crashing `500 RuntimeException: Session store not set on request`, while preserving `session_revoked` (`401`) on stateful SPA sessions.
3. **Privilege Escalation & Last-Admin Protection**:
   - `RbacAdminController` blocks assigning permissions not held by the actor (`403`), locks `admin` system role permissions (`422`), and blocks deleting system or assigned roles (`422`).
   - `StaffUserController` blocks self-role changes (`422`), self-suspension (`403`), non-admin invitation/promotion to `admin` (`403`), and demoting or suspending the last active administrator (`422`).
4. **PII, Secret & Content Protections**:
   - Masked staff emails for viewers lacking `users.suspend`; password hashes, API credential secrets, webhook signing secrets, and AI provider keys are never returned after one-time minting.
   - Audit log explorer (`meta.immutable = true`) masks secret keys in diff inspection.
   - `SeoService` rejects external redirects (`https://`, `//`, `javascript:`) and multi-hop loops (`422`).
   - `CmsContentSanitizer` + `safe-html` sanitize rich CMS content; `CmsMediaLibraryService` blocks deleting media attached to published CMS content (`422`).
   - `PromptInjectionGuard` flags/sanitizes injection attempts (`AiIntelligenceTest`, `Phase29SecurityHardeningTest`).
