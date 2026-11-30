# Checkpoint D — Help Center Migration

## Route

`/help` → CMS bridge + `HelpCenterDesignView` fallback.

## Mapped sections (when published)

- `ai_search_banner` — search UI (routes to `/search`, not fabricated answers)
- `help_order_rail` — CMS labels + sign-in / track CTAs; **no fabricated orders**
- `faq_accordion` — CMS FAQ items
- `contact_form` — posts to `/cms/forms/{key}/submit`

## Domain boundaries

Orders, payments, tickets remain outside CMS. `/help/faq` fixture page unchanged in this checkpoint (optional later bind to FAQ sections).
