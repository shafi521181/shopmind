# Checkpoint K — CMS Revalidation Security

## Flow (implemented)

1. Admin publishes page → `CmsPageService` creates published snapshot.  
2. `CmsStorefrontRevalidationService::invalidatePage` POSTs to `CMS_STOREFRONT_REVALIDATE_URL` with header `x-cms-revalidate-secret: CMS_REVALIDATE_SECRET`.  
3. Next.js `POST /api/revalidate/cms` compares header to server `CMS_REVALIDATE_SECRET`, then `revalidatePath` / `revalidateTag`.

## Security properties

| Check | Status |
|-------|--------|
| Secret server-side only | **Yes** — Laravel config + Next `process.env` (not `NEXT_PUBLIC_`) |
| Missing secret on storefront | Returns **503** `revalidate_not_configured` |
| Wrong/missing header | Returns **401** `unauthorized` |
| Constant-time compare | Strict equality (string); rotate secrets operationally |
| Idempotent | Revalidating same paths/tags is safe |
| Failure logging | Laravel logs `cms.storefront_revalidate_failed` with slug + message — **does not log secret** |
| Silent skip if unset | Backend no-ops when URL/secret empty (local-safe) |

## Scheduled publishing

- `cms:process-schedules` every minute (`routes/console.php`)  
- Requires queue worker + scheduler timer in production

## Production requirements

1. Generate a long random `CMS_REVALIDATE_SECRET`.  
2. Set **identical** value on backend and storefront runtime env.  
3. Set `CMS_STOREFRONT_REVALIDATE_URL=https://www…/api/revalidate/cms`.  
4. Ensure storefront can reach API publish path and API can reach storefront revalidate URL (network allowlist).  
5. Retry: republish or call revalidate endpoint again after transient failure.

## Gate status

**Implemented** in code.  
**BLOCKED** for production activation — paired secrets not present in local/prod env scans (Checkpoint J/K).
