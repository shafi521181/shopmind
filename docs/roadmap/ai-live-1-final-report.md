# AI-LIVE-1 — Production AI Provider Foundation & Readiness

**Date:** 2026-11-23  
**Mode:** Mocked HTTP foundation only (no `.env` edits, no shared MySQL, no real OpenAI calls, no paid usage, no deploy/commit)  
**Isolated DB:** PHPUnit `sqlite` `:memory:`  
**Default provider:** **sandbox** (`AI_LIVE_CALLS_AUTHORIZED=false`)  
**Verdict:** **PASS** (mocked contracts) / production model quality **UNVERIFIED**  
**Public launch:** **NOT READY**

---

## 1. What requires an external model vs local deterministic

| Feature | External model needed? | AI-LIVE-1 path |
| --- | --- | --- |
| Shopping Assistant | Optional (UX text) | OpenAI chat via shared client when AUTHORIZED; sandbox grounded fallback always |
| Product Description / SEO | Optional (draft copy) | OpenAI JSON drafts when AUTHORIZED; else deterministic sandbox draft; always `pending_review` |
| Semantic Embeddings | Optional (neural vectors) | OpenAI `/embeddings` wired; default remains **local** deterministic |
| Review Summary | Optional (LLM phrasing) | OpenAI JSON summarizer wired; default remains **local** |
| Visual Search | Neural optional | **Capability unsupported** — local histogram/edge only; neural still refused |
| Forecasting | No | Deterministic SMA preserved |
| Fraud Scoring | No | Deterministic ruleset preserved (no auto-reject) |

---

## 2. Adapters implemented / reused

| Component | Status |
| --- | --- |
| `OpenAiHttpClient` | **New** — auth gate, timeout, retry/backoff, error codes, no secret/PII logs |
| `OpenAiProvider` (chat) | **Reused/hardened** — uses shared client |
| `OpenAiEmbeddingProvider` | **Wired** (was refuse stub) |
| `OpenAiReviewSummaryProvider` | **Wired** (was refuse stub) |
| `ProductAiAssistService` | **Extended** live draft path + approval lock |
| `LiveConversation` / sandbox | **Reused** |
| Forecast / Fraud / Visual local | **Preserved** |
| `AiProviderReadinessService` | **New** — MOCKED / CONFIGURED / AUTHORIZED / LIVE_VERIFIED |

---

## 3. Files changed

- `backend/app/Services/Ai/Providers/OpenAiHttpClient.php` (new)
- `backend/app/Services/Ai/Providers/OpenAiProvider.php`
- `backend/app/Services/Ai/AiProviderReadinessService.php` (new)
- `backend/app/Services/Ai/AiProviderManager.php`
- `backend/app/Services/Search/Embeddings/OpenAiEmbeddingProvider.php`
- `backend/app/Services/Ai/Reviews/OpenAiReviewSummaryProvider.php`
- `backend/app/Services/Catalog/ProductAiAssistService.php`
- `backend/app/Services/Search/Visual/NeuralImageFeatureExtractor.php`
- `backend/app/Http/Controllers/Api/V1/Ai/AiAdminController.php`
- `backend/routes/api.php` (`GET /staff/ai/readiness`)
- `backend/config/shopmind.php` (`retry_backoff_ms`)
- `backend/tests/Feature/Api/V1/Ai/AiLive1FoundationTest.php` (new)
- `admin/src/services/ai-ops.ts`, `admin/src/features/ai/AiProvidersPage.tsx`
- `docs/roadmap/ai-live-1-final-report.md`

---

## 4. Tests (exit codes)

| Suite | Result | Exit |
| --- | --- | --- |
| `AiLive1FoundationTest` | **6 passed** | **0** |
| Focused AI live/admin/sem/rev/fcst/fraud/PIM filter | **46 passed** | **0** |

No real OpenAI network calls (`Http::fake` / `preventStrayRequests`).

---

## 5. Mock vs live readiness

| Layer | Status |
| --- | --- |
| Mocked HTTP contracts | **PASS** |
| `AI_LIVE_CALLS_AUTHORIZED` default | **false** |
| Unauthorized credentials → no HTTP | **PASS** |
| `LIVE_VERIFIED` | **false** (never auto-set) |
| Production answer quality / cost at scale | **UNVERIFIED** |

---

## 6. Feature-level capability matrix

| Feature | Readiness (default) | Notes |
| --- | --- | --- |
| Shopping Assistant | MOCKED (sandbox) | Live text only if AUTHORIZED |
| Product Description | MOCKED / optional AUTHORIZED | Drafts cannot publish without review |
| Semantic Embeddings | MOCKED (local) | OpenAI when provider=openai + AUTHORIZED |
| Review Summary | MOCKED (local) | Same |
| Visual Search | MOCKED | Neural **unsupported** |
| Forecasting | MOCKED | Deterministic only |
| Fraud Scoring | MOCKED | Deterministic only |

Admin: `GET /api/v1/staff/ai/readiness` + config embed; Providers page shows states.

---

## 7. Credentials, cost, quality gaps

**Credentials (names only):** `OPENAI_ENABLED`, `OPENAI_API_KEY`, `OPENAI_ORGANIZATION`, `OPENAI_MODEL`, `OPENAI_BASE_URL`, `AI_PROVIDER`, `AI_LIVE_CALLS_AUTHORIZED`, optional `AI_EMBEDDING_PROVIDER` / `AI_OPENAI_EMBEDDING_MODEL`, `AI_REVIEW_SUMMARY_PROVIDER`, `AI_PRICE_*_PER_MILLION_MINOR`.

**Cost controls:** RPM, session token budget, max output tokens, timeout, retry backoff; usage logged without keys/PII.

**Blockers:** No production key in this checkpoint; live flag off; quality eval datasets not human-signed; neural visual unavailable; Meilisearch optional/unverified; public launch blocked on payments/shipping/AI quality.

**Rough cost (indicative only):** gpt-4o-mini chat ~$0.15–$0.60 / 1M tokens + embeddings text-embedding-3-small ~$0.02 / 1M — configure `AI_PRICE_*` for Admin estimates. Not a production quote.

---

## 8. Acceptance

| Criterion | Result |
| --- | --- |
| Mocked provider contracts pass | **PASS** |
| Live AI disabled by default | **PASS** |
| No unauthorized provider requests | **PASS** |
| Deterministic local features operational | **PASS** |
| AI drafts cannot bypass approval/catalog publish | **PASS** |
| Real model quality / delivery | **UNVERIFIED / BLOCKED** |
| No shared commerce/financial mutations | **PASS** |

**AI-LIVE-1:** **PASS** (foundation/mocked) · Live quality: **BLOCKED** · **Public launch: NOT READY**

STOP after AI-LIVE-1.
