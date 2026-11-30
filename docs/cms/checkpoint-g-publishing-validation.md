# Checkpoint G — Publishing Validation

## Workflow (unchanged + verified)

Edit → Save draft → Preview token → Submit → Approve → Publish → Public snapshot → Optional revalidate

## Guards

| Guard | Status |
|-------|--------|
| Draft isolation | Public 404 for unpublished home (seed test) |
| Snapshot isolation | F test — draft upsert does not change public |
| Unsupported sections | Publish rejects non-allowlist enabled types |
| Revalidation | Secret header required on `/api/revalidate/cms` |
| Nav publish | `is_published` required for public menu API |
| Forms | Rate limit + honeypot + field validation |

## Homepage publication checklist

See `checkpoint-g-homepage-14-sections.md`. Seed never publishes.
