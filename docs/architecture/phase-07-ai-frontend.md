# Phase 07 — AI Search & Conversational Shopping Frontend

**Date:** 2026-11-16  
**Stitch sources:** `09. AI Search Results.html`, `09.AI Shopping Assistant.html`, mobile assistant pair, `contextual_floating_ai_shopping_concierge_assistant.html`

## Routes

| Route | Role |
|-------|------|
| `/search` | AI Search + keyword fallback |
| `/ai` | Full Shopping Studio |
| Floating drawer | Global concierge (`AILauncher`) |

## Contracts

`src/types/ai.ts` — `ChatMessage`, `AiRecommendation`, `AiSearchRequest/Response`, streaming chunks.

## Adapter (until Phase 19)

- `services/ai-search.ts` / `services/ai-assistant.ts`
- Fixture-only when `NEXT_PUBLIC_USE_AI_FIXTURES` (or catalog fixtures) enabled
- **No OpenAI keys in the browser** — client calls app adapters only
- Image attach UI gated by `NEXT_PUBLIC_AI_IMAGE_ATTACHMENTS` (default off)
- Session history in `sessionStorage`; authenticated persistence stub only when capability flag + userId

## Safety

- `sanitizeAiText` before render
- Intent / confidence labels only when adapter computes them
- Ambiguous / empty / unavailable states with exit to `/shop`
- Duplicate send blocked via in-flight guard + Stop/abort

## Manual QA

1. `/search?q=wireless%20headphones%20under%2015000` — intent + matches  
2. Toggle keyword mode — no invented intent  
3. `/ai` — Bangla prompt streams; product cards ATC/compare  
4. Floating AI shares session with `/ai`  
5. Stop mid-stream; retry; escalate → `/help`  
6. Exit AI → Shop  

## Verification (2026-11-16)

- `npm run typecheck` — pass  
- `npm run test` — 30 tests pass  
- `npm run lint` — pass  
- `npm run build` — pass (`/search`, `/ai`)
