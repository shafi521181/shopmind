# AI-VIS-1 — Visual Product Search

**Date:** 2026-11-23  
**Mode:** Local deterministic image fingerprints only (no live AI, no upload retention, no `.env` edits, no deploy/commit)  
**Public launch:** **NOT READY**

---

## Verdict: **PASS**

Customers can upload a supported image and receive cosine-ranked published products from indexed catalog media. Features use a **non-neural** histogram/edge extractor. Neural/CLIP visual quality remains **UNVERIFIED**. Uploads are ephemeral (not stored).

---

## Audit (reuse)

| Layer | Finding |
| --- | --- |
| Media | `MediaService` JPEG/PNG/WebP + 5MB; `ProductMedia` on public disk |
| Search/visibility | `CatalogGrounding::publishedByIds` + `ProductQueryService` filters |
| Vectors | Pattern from AI-SEM-1 text embeddings; separate `product_image_features` |
| Prior visual search | **MISSING** (ROADMAP-0 #18; UI camera was decorative) |

---

## Implemented

1. **Local extractor** (`hist-edge-v1`) — 32×32 resample, RGB histogram + edge grid; clearly labeled non-neural.
2. **Neural stub** — unavailable; refuses unless live-authorized (still unwired).
3. **Index** — `product_image_features`; `IndexProductImageFeatures` job; hooks on media upload/attach/delete + catalog visibility.
4. **Secure search** — `POST /api/v1/ai/visual-search` (throttle:ai): mime/size/dimension/pixel bounds; rejects malformed/unsupported/oversized; **does not retain** query images.
5. **Ranking** — cosine similarity → published-only grounding → optional catalog filters.
6. **Storefront** — `VisualSearchControl` on `/search` (loading/invalid/empty/error/ready); header camera → `/search?visual=1`.
7. **Status** — `GET /ai/visual-search/status` exposes capability + `neural_quality: UNVERIFIED`.

---

## Future neural provider requirements (UNVERIFIED)

| Item | Requirement |
| --- | --- |
| Provider | CLIP / OpenAI vision embedding / equivalent |
| Env | Server-only API key; `AI_LIVE_CALLS_AUTHORIZED=true` only after written auth |
| Index | Re-embed all published primary images; versioned model id |
| Eval | Golden-set recall@K / nDCG vs local baseline; latency & cost |
| Privacy | Keep ephemeral uploads unless separately authorized retention policy |

---

## Files (primary)

**Backend:** migration `product_image_features`; `ProductImageFeature`; `Services/Search/Visual/*`; `IndexProductImageFeatures`; `PublicVisualSearchController`; Media + CatalogSearchObserver hooks; `shopmind.ai.visual_search`; `AiVis1VisualSearchTest`

**Storefront:** `visual-search-api.ts`; `VisualSearchControl` (+ test); search page integration; `SearchBar` visual entry

**Docs:** `docs/roadmap/ai-vis-1-final-report.md`

---

## Tests

| Suite | Result | Exit |
| --- | --- | --- |
| `AiVis1VisualSearchTest` (5) | **30 assertions passed** | **0** |
| `VisualSearchControl.test.tsx` (3) | **passed** | **0** |
| `SearchBar.test.tsx` (1) | **passed** | **0** |

Full regression / browser E2E: **not run**.

---

## Security / ranking verification

| Check | Result |
| --- | --- |
| Draft excluded from index/results | PASS |
| Invalid/oversized rejected | PASS |
| Upload not retained (`retained=false`) | PASS |
| No HTTP / live AI | PASS |
| Color-similar ranks above dissimilar (local) | PASS |

---

## Local vs neural

| Track | Status |
| --- | --- |
| Local histogram/edge similarity | **PASS** |
| Neural visual-search quality | **UNVERIFIED** |

---

## Remaining blockers (launch)

- Wire & authorize neural embedding provider + full reindex
- Production quality evaluation on real catalog imagery
- Broader CRED-0 / ROADMAP-0 launch gaps

**Public launch: NOT READY**

---

## STOP

AI-VIS-1 complete. Do not proceed to later checkpoints in this turn.
