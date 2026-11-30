# Checkpoint F — Publishing & Cache

## Snapshot isolation

`CmsPageService::publicBySlug` prefers `published_snapshot.sections` so draft upserts cannot leak while a prior publish remains public.

## Revalidation

On successful publish:

1. Atomic snapshot + revision (existing)
2. `CmsStorefrontRevalidationService::invalidatePage` POSTs to `CMS_STOREFRONT_REVALIDATE_URL` with header `x-cms-revalidate-secret: CMS_REVALIDATE_SECRET`
3. Storefront route `POST /api/revalidate/cms` calls `revalidatePath` / `revalidateTag`

If secret/URL unset, revalidation is a no-op (safe for local). Secret is server-only — never `NEXT_PUBLIC_*`.

## Preview

Unchanged: tokenized `/cms/preview` + storefront `/preview/cms`.
