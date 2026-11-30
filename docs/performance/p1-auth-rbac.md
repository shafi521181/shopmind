# P1 authentication and RBAC

## What the traces showed

Product list on Apache: 9 queries and about 10–29 ms of SQL. That set is the paginator, brand, category, media, variants, and balances. It is not a per-row permission query.

`User::hasPermission` returns from the `StaffRole` enum when the role already grants the permission. If it does not, it loads `roles.permissions` once. `relationLoaded('roles')` keeps that result for the rest of the request, so later checks on the same user do not query again. A new request loads the user again, so a role change is visible on the next request.

## What was not changed

Sanctum, `EnsureAccountIsActive`, and `EnsureStaff` still run on staff routes. No permission check was removed or cached across requests.

The benchmark sends `Authorization: Bearer`. Session locking does not apply to those calls. `SESSION_DRIVER` is still `database` for cookie sessions.

## Concurrent 401s

The full Apache benchmark recorded 401 responses inside the 20-wide product burst (6 of 20, then 8 of 20). Two later isolated bursts of 20, with their own token, were 20 times 200. No auth code was changed to chase the unreproduced 401s. See `p1-php-runtime.md`.
