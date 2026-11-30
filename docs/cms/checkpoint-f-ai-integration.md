# Checkpoint F — AI Integration

## Sections

| Type | Behavior |
|------|----------|
| ai_search_banner | Existing — links into AI search UX |
| ai_assistant_cta | Editorial CTA to `/ai` |
| ai_recommendation | Prefers live AI when session exists; **Checkpoint F ships featured-catalog fallback** labeled clearly when no session |

## APIs used / available

- `POST /ai/sessions`, chat/stream — assistant pages
- `GET /ai/search` — AI search
- `POST /ai/recommend` — requires `session_token` + `q` (not silently called without session)
- `POST /ai/compare`, `/ai/advise` — existing product flows

## Safety rules

- No fabricated recommendations or specs
- Empty / fallback states instead of invented products
- No order/payment actions from AI sections
