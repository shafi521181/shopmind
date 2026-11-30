# Checkpoint M7 — RBAC & Staff Management

## Unified Authorization & Privilege Escalation Guards
- **`User::hasPermission()` & `effectivePermissions()` (`backend/app/Models/User.php`)**:
  - Evaluates both built-in `StaffRole` enum permissions and database-assigned `roles.permissions` (default deny).
- **`EnsureStaff` Middleware (`backend/app/Http/Middleware/EnsureStaff.php`)**:
  - Supports multi-permission OR syntax (`|`, `,`), e.g. `staff:tickets.manage|ai.manage`.
- **`RbacSeeder.php`**:
  - Seeds all canonical permissions from `StaffRole::cases()`, assigns `is_system = true` and `hierarchy_rank` to `admin` / `manager` / `support`, and syncs `admin@shopmind.local`.
- **RBAC Mutation Protection (`RbacAdminController.php`)**:
  - Blocks granting any permission slug not held by the acting user (`403`).
  - Locks `admin` system role permissions (`422`).
  - `DELETE /staff/rbac/roles/{role}` blocks deleting system roles or roles assigned to staff (`422`).
- **Staff Lifecycle Protection (`StaffUserController.php`)**:
  - Blocks self-role changes (`422`) and self-suspension (`403` via `UserPolicy`).
  - Blocks non-admin staff from inviting or promoting `admin` (`403`).
  - Prevents demoting or suspending the last active administrator (`422`).
  - Masks staff emails in `GET /staff/users` and `GET /staff/teams` for viewers lacking `users.suspend`.
  - Exposes `recent_activity` (from `AuditEvent` when actor holds `audit.view`) on `GET /staff/users/{user}`, without exposing password hashes or tokens.

## Admin UI Parity
- `RbacPages.tsx` & `StaffPages.tsx` replaced all 8 raw `<pre>` JSON dumps with DataTables, role permission modal editors, searchable Permission Matrix, Effective Permission Inspector, Access Reviews, Separation-of-Duties table, Staff Directory search/role/status filters, and full Staff Profile editing + role/team assignment + session revocation.
