# AI-PAGE-FINAL — AI Shopping Assistant Functional Acceptance

**Checkpoint:** AI-PAGE-FINAL  
**Target:** `http://127.0.0.1:3000/ai`  
**Date:** 2026-11-24  
**Prior:** `docs/roadmap/ai-page-dynamic-1-final-report.md`  
**Verdict:** **PARTIAL**  
**Public launch:** **NOT READY**

---

## Functional acceptance matrix

### Checkpoint 1 — Chat functionality

| # | Criterion | Result | Evidence |
|---|---|---|---|
| 1 | New conversation creation | **PASS** | Studio “New conversation” → `reset()`; browser cleared history + restored starter prompts |
| 2 | Existing session retrieval | **PASS** | `liveGetAiSession` + unit restore test |
| 3 | Multi-turn context | **PASS** | Same session token reused; unit + backend multi-turn contracts |
| 4 | Suggested prompt submission | **PASS** | Unit + browser “Show available products” |
| 5 | Chat history rendering | **PASS** | User/assistant bubbles + product cards |
| 6 | Session reset | **PASS** | Clears token/messages; browser confirmed |
| 7 | Loading + duplicate-submit prevention | **PASS** | “Looking through the catalog…”; in-flight guard tested |
| 8 | API errors / timeouts | **PASS** | Network/timeout keeps draft + alert (unit) |
| 9 | Empty results | **PASS** | Status only when latest assistant has zero products (hardened) |
| 10 | Mobile chat usability | **PASS** *(layout)* | Responsive grid + sticky composer + safe-area; not device-lab tested |

### Checkpoint 2 — Product grounding

| # | Criterion | Result | Evidence |
|---|---|---|---|
| 1 | Backend catalog recommendations | **PASS** | Live chat returns published saree |
| 2 | Authoritative name/price/image | **PASS** | ৳2,250 / ৳2,500; parse contracts |
| 3 | Variant + stock current | **PASS** | Cyan/Green · In stock; Add disabled until variant |
| 4 | Unpublished excluded | **PASS** *(backend)* | ShoppingAssistant published-only messaging; PHPUnit invent/reject |
| 5 | PDP routes correct | **PASS** | `/products/pistachio-printed-and-appliqued-cotton-saree` |
| 6 | No fixture / hardcoded replies | **PASS** | No Lumière/Encrypted/Gulshan on `/ai` |
| 7 | No invented commerce facts | **PASS** | Backend invent product/price rejected; client parse drops incomplete rows |
| 8 | Compare uses catalog | **PASS** | Unit: `liveAiCompare([11,12])` + verified attributes |

### Checkpoint 3 — Commerce actions

| # | Criterion | Result | Evidence |
|---|---|---|---|
| 1 | Add to Cart → LiveCart | **PASS** *(unit)* | `addItem(variantId, 1)` |
| 2 | Wishlist → Wishlist provider | **PASS** *(unit)* | `toggle(productId, variant?)` |
| 3 | Variant selection respected | **PASS** | Add disabled until selected; selected id passed |
| 4 | Auth requirements respected | **PASS** *(provider)* | Existing LiveCart/Wishlist guest/auth paths unchanged |
| 5 | Errors displayed | **PASS** | Cart error text + AI alert |
| 6 | No duplicate cart mutations | **PASS** *(unit)* | Local `adding` + parent `pending` guard |

**Browser mutating cart/wishlist:** **BLOCKED** (isolation not proven).

### Checkpoint 4 — AI safety

| # | Criterion | Result | Evidence |
|---|---|---|---|
| 1 | Live OpenAI unauthorized | **PASS** | PHPUnit + UI “Catalog sandbox” / live model not called |
| 2 | Deterministic fallback disclosed | **PASS** | Composer + sidebar copy |
| 3 | No fake live AI responses | **PASS** | `live_model_called: false` path |
| 4 | No provider credentials exposed | **PASS** | Client uses API only; no secrets in UI |
| 5 | No cross-session customer leakage | **PASS** | Owner-keyed storage + PHPUnit cross-customer isolation |
| 6 | Consent / personalization rules | **PASS** *(unchanged)* | Existing providers; no new personalization bypass |
| 7 | Errors never fall back to fixture commerce | **PASS** | Fail-closed errors; no fixture product injection on `/ai` |

### Checkpoint 5 — Browser verification

| Check | Result |
|---|---|
| Read-only `/ai` smoke | **PASS** (HTTP 200, live studio, catalog reply, sandbox disclosure, PDP href) |
| Isolation probe `GET /api/v1/testing/isolation-probe` | **404 / unavailable** on shared `:8000` |
| Laragon staging DB isolation | **Not verified** (`shopmind_staging` still unprovisioned per STAGING-LARAGON-1) |
| Mutating commerce browser E2E | **BLOCKED** |

---

## Issues found and fixed

1. **Empty-result false positive** — empty banner could show after any user turn without products in the whole thread. **Fixed:** show only when the latest assistant message has `products.length === 0`.
2. **Duplicate Add to Bag** — rapid clicks could fire before parent `pending` flipped. **Fixed:** local `adding` state on `AiProductCard` + clearer cart error message.
3. **Acceptance coverage gaps** — multi-turn restore, network empty path, compare, parse grounding, wishlist toggle, duplicate bag. **Fixed:** expanded focused tests.

No redesign. No duplicate AI engines. No `.env` / shared MySQL / OpenAI enablement.

---

## Files changed

- `storefront/src/features/ai/components/AiAssistantLiveStudio.tsx`
- `storefront/src/features/ai/components/AiAssistantLiveStudio.test.tsx`
- `storefront/src/features/ai/concierge/AiProductCard.tsx`
- `storefront/src/features/ai/concierge/concierge.test.tsx`
- `storefront/src/features/ai/concierge/parse.test.ts` *(new)*
- `docs/roadmap/ai-page-final-acceptance-report.md` *(this file)*

---

## Tests and exit codes

### Storefront (Vitest)

```text
npx vitest run src/features/ai/components/AiAssistantLiveStudio.test.tsx \
  src/features/ai/concierge/concierge.test.tsx \
  src/features/ai/concierge/parse.test.ts
```

- **Exit code:** `0`
- **Result:** 3 files, **19 passed**

### Backend (PHPUnit, focused safety — sqlite test harness)

```text
php artisan test --filter="AiLiveProviderTest::test_provider_configuration_does_not_call_a_model_without_authorization|…|test_fallback_is_not_labeled_live|…|test_cross_customer_isolation|…|test_invented_product_is_rejected|…|test_invented_price_is_rejected"
```

- **Exit code:** `0`
- **Result:** **5 passed** (30 assertions)

---

## Browser evidence (read-only / soft AI session)

| Observation | Detail |
|---|---|
| URL | `http://127.0.0.1:3000/ai?smoke=ai-page-final` |
| Studio marker | `data-ai-studio="live"` |
| Reset | New conversation restored starter prompts; chat products cleared |
| Prompt | “Show available products” → loading → catalog reply |
| Product | Pistachio Printed and Appliqued Cotton Saree · ৳2,250 · In stock |
| PDP | `/products/pistachio-printed-and-appliqued-cotton-saree` |
| Safety chrome | Catalog sandbox; “Published catalog. A live model was not called.” |
| Fixture leak | **None** |
| Add to Bag without variant | **Disabled** |
| Cart mutate E2E | **Not executed** |

---

## Unverified scenarios

1. Mutating Add to Cart / Wishlist browser E2E on isolated staging.
2. Physical mobile device lab (responsive layout only).
3. Live OpenAI authorized path (intentionally disabled).
4. Isolation probe green on Laragon staging API (`:8011` / `shopmind_staging`).

---

## Final status

**PARTIAL** — Functional chat, grounding, safety, and unit commerce wiring accepted; mutating browser commerce remains **BLOCKED** without proven isolation.

**Public launch: NOT READY**

**STOP after AI-PAGE-FINAL.**
