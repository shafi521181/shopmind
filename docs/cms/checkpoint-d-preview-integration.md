# Checkpoint D — Preview Integration

## Endpoint

Storefront: `GET /preview/cms?token={plain}`  
API: `GET /api/v1/cms/preview?token=` (Checkpoint C)

## Behavior

- Requires valid short-lived token (hash stored server-side)
- Renders `PageRenderer` with preview banner
- Metadata `robots: noindex,nofollow`
- Expired/invalid tokens → graceful error page
- Does not alter published `/about|/journal|/help`

## Admin

Section manager “Preview token” copies API preview path; storefront route is `/preview/cms?token=…` for design-preserving draft review.
