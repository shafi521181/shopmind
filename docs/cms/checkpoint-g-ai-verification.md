# Checkpoint G — AI Verification

## Entry points

| Surface | Behavior |
|---------|----------|
| `/ai` | Session chat / stream (existing) |
| AI launcher | Shell floating entry |
| `ai_search_banner` | Help/search CMS |
| `ai_assistant_cta` | CTA to `/ai` |
| `ai_recommendation` | Client: start session → `POST /ai/recommend` → resolve catalog slugs |

## Fallback labeling

When AI session/recommend fails, UI copy states:

> Showing featured catalog items — not personalized AI output.

`data-ai-mode` attribute: `ai` | `fallback` | `loading` | `empty`.

## Anonymous vs authenticated

Session start is public (throttled). No fabricated scores. No order/payment from AI sections.
