# AI-SEM-1 — True Semantic Product Search

**Date:** 2026-11-23  
**Mode:** Embedding-based hybrid search with **local deterministic vectors only** (no OpenAI HTTP, no `.env` edits, no shared MySQL mutations, no deploy/commit)  
**Public launch:** **NOT READY**

---

## Verdict: **PASS**

Real cosine-similarity retrieval over stored product embeddings runs alongside lexical ranking when `AI_SEMANTIC_ENABLED=true`. Default remains lexical-only (`semantic_enabled=false`) so AI-2A/2B/2C contracts stay green. OpenAI embedding path refuses unless live calls are authorized (and still has no HTTP client). Production neural quality and scale remain **UNVERIFIED**.

---

## Audit (reuse)

| Layer | Finding |
| --- | --- |
| Lexical | `LexicalCandidateRetriever` + `product_search_documents` unchanged as primary candidates |
| Filters | `ProductQueryService::listPublished` still applies category/price/availability/visibility/variants |
| API | `/api/v1/ai/search` + autocomplete contracts preserved; `semantic_available` now accurate |
| Prior stub | `DisabledSemanticRetrieval` now delegates to `SemanticCandidateRetriever` |

---

## Implemented

1. **EmbeddingProvider** abstraction — `local` (deterministic hash-bag + synonym expansion) and `openai` (always unavailable / throws when unauthorized).
2. **ProductVectorStore** — `DatabaseProductVectorStore` on `product_embeddings` (JSON vectors, provider/model/content_hash).
3. **SemanticCandidateRetriever** — embed query → cosine vs stored vectors → ranked ids; sync/remove for incremental index.
4. **Hybrid merge** in `SqlCatalogSearchIndex` — normalize lexical + semantic scores with configurable weights; `retrieval_mode=hybrid_lexical_vector` when vectors hit.
5. **Jobs** — `IndexProductEmbedding` queued after document index when semantic enabled; unpublished/drafts remove vectors.
6. **Status flags** — `semantic_available` true only when enabled + provider available + ≥1 embedding; lexical fallback when disabled/empty/outage.
7. **Safety** — draft/unpublished never returned (published listing filter + sync removes vectors); `Http::fake` / no OpenAI calls in tests; `AI_LIVE_CALLS_AUTHORIZED` remains false.

---

## Production dependencies (not configured this checkpoint)

| Env / config name | Purpose | Status |
| --- | --- | --- |
| `AI_SEMANTIC_ENABLED` | Turn on vector retrieval (default `false`) | Documented; not set in `.env` |
| `AI_EMBEDDING_PROVIDER` | `local` \| `openai` | Default `local` |
| `AI_EMBEDDING_DIMENSIONS` | Vector size (local default 64) | Config only |
| `AI_HYBRID_LEXICAL_WEIGHT` / `AI_HYBRID_SEMANTIC_WEIGHT` | Hybrid blend | Config only |
| `AI_SEMANTIC_MIN_SCORE` | Cosine floor | Config only |
| `AI_OPENAI_EMBEDDING_MODEL` | Future OpenAI model id | Unused live |
| `OPENAI_API_KEY` + `AI_LIVE_CALLS_AUTHORIZED=true` | Live embeddings | **FORBIDDEN** until AI-LIVE / dedicated auth |
| Optional Meilisearch | Lexical boost only; not the vector store | UNVERIFIED process health |
| Queue worker | Processes `IndexProductEmbedding` | Required when semantic on |

### Live verification requirements (explicitly UNVERIFIED)

1. Choose production embedding vendor (OpenAI or other) and wire HTTP client under live-auth gate.
2. Enable semantic on non-prod; reindex all published products; confirm `product_embeddings` coverage.
3. Golden-set NL synonym/intent queries vs lexical baseline (MRR / nDCG); measure latency at catalog scale.
4. Failover drill: disable provider / empty table → lexical still returns public products.
5. Do **not** treat local hash-bag quality as production neural quality.

---

## Files (primary)

**Backend**
- `database/migrations/2026_11_23_020000_create_product_embeddings_table.php`
- `app/Models/ProductEmbedding.php`
- `app/Services/Search/Embeddings/*` (provider + local + openai + manager)
- `app/Services/Search/Vectors/*`
- `app/Services/Search/SemanticCandidateRetriever.php`
- `app/Services/Search/DisabledSemanticRetrieval.php` (delegate)
- `app/Services/Search/ProductSearchIndexer.php` (queue embedding / remove vectors)
- `app/Jobs/IndexProductEmbedding.php`
- `app/Services/Ai/Search/SqlCatalogSearchIndex.php` (hybrid merge)
- `app/Services/Ai/Search/CatalogSearchManager.php` (`semantic_available`)
- `app/Services/Ai/SemanticSearchService.php` (flags + per-hit scores)
- `app/Providers/AppServiceProvider.php` (`ProductVectorStore` bind)
- `config/shopmind.php` (search semantic keys)
- `tests/Feature/Api/V1/Search/AiSem1SemanticSearchTest.php`

**Docs:** `docs/roadmap/ai-sem-1-final-report.md`

---

## Tests

| Suite | Result | Exit |
| --- | --- | --- |
| `AiSem1SemanticSearchTest` (7) | **37 assertions passed** | **0** |
| `Ai2bSearchQualityTest::test_follow_up_keeps_budget_and_public_contract` | **passed** (`semantic_available=false` default) | **0** |

Full regression: **not run** (per constraints).

---

## Hybrid / fallback results (fixtures)

| Scenario | Result |
| --- | --- |
| Query “comfortable couch…” vs Sofa / Laptop / Headphones | Sofa rank-1 via **cosine** on local vectors |
| Hybrid + `max_price` minor filter | Cheap sofa kept; luxury sofa filtered; draft excluded |
| `semantic_enabled=false` or empty embeddings | Lexical hits; `semantic_available=false` |
| OpenAI driver selected | Provider unavailable; no HTTP |
| Unpublish via indexer | Embedding row removed |

---

## Mock/local vs live

| Track | Status |
| --- | --- |
| Local deterministic embeddings + SQLite fixtures | **PASS** |
| Hybrid ranking + filter/visibility | **PASS** |
| Lexical fallback without vectors | **PASS** |
| Unauthorized OpenAI refusal | **PASS** |
| Real OpenAI / production ANN scale / neural quality | **UNVERIFIED** |

---

## Remaining blockers (launch)

- Production embedding vendor + authorized live key path
- Full catalog reindex + queue ops under load
- Quality eval on real catalog (local hash-bag ≠ neural)
- Meilisearch process still optional/UNVERIFIED
- Broader omnichannel / payment / shipping launch blockers unchanged from CRED-0 / ROADMAP-0

**Public launch: NOT READY**

---

## STOP

AI-SEM-1 complete. Do not proceed to later checkpoints in this turn.
