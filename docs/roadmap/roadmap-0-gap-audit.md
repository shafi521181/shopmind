# ROADMAP-0 — Complete Feature Gap Audit

**Date:** 2026-11-22  
**Mode:** READ-ONLY (no code, `.env`, DB, deploy, or commit changes)  
**Baseline audits:** `docs/roadmap/master-feature-inventory.md` (2026-11-20) + SF/COM/CAT/AI/SHIP/PAY acceptance reports through PAY-FINAL  
**Public launch:** **NOT READY** — entire roadmap + final acceptance required before launch (project decision)

### Status key

| Status | Meaning |
| --- | --- |
| **COMPLETE** | Code + automated tests + acceptance evidence for the intended sandbox/dev scope; no material product gap for that feature |
| **PARTIAL** | Substantial code (and often tests), but missing storefront/admin/API pieces, dual fixture paths, or incomplete journeys |
| **MISSING** | No meaningful implementation found |
| **BLOCKED** | Implementation intentionally gated on external credentials/providers, or cannot complete without them |
| **UNVERIFIED** | Code may exist; live external behavior or browser E2E not evidenced |

Evidence layers noted as: **Code** / **Auto** (automated tests) / **Browser** / **Live** (real external provider).

---

## 1. Original 29 features

| # | Feature | Status | Code | Auto | Browser | Live | Gaps / notes |
|---:|---|---|---|---|---|---|---|
| 1 | Homepage & CMS | **PARTIAL** | Yes | Yes (CMS suites) | PARTIAL | N/A | Admin CMS + public CMS APIs exist; storefront still has fixture fallback (`cms-page.ts`, homepage fixtures). SF-1 reduced fixture bleed; not fully fixture-free. |
| 2 | Catalog & Variants | **PARTIAL** | Yes | Yes (CAT/COM) | Yes (CAT/COM/AI-2C) | N/A | Strong PIM + live catalog APIs; CAT-2.x accepted. Fixture catalog helpers remain as fallback. Shared-DB empty cases documented in AI-1E. |
| 3 | Filters | **PARTIAL** | Yes | Yes | Yes (AI-2C.3) | N/A | Facets + lexical search overlay PASS. Not every merchandising surface proven. |
| 4 | Cart & Wishlist | **PARTIAL** | Cart yes; wishlist **no API** | Cart yes | Cart yes (COM-2B) | N/A | Live cart via `live/cart-api` when fixtures off. **Wishlist:** local/fixture only (`WishlistProvider`); **no** `wishlist` route in `api.php`. |
| 5 | Checkout | **PARTIAL** | Yes | Yes | COD yes; online mocked | **BLOCKED** | SF-2/COM-2 COD live path PASS. PAY-1A+ online initiate/sandbox/IPN mocked PASS. Real SSLCommerz/bKash **BLOCKED**. Dual design/fixture checkout views remain when flags on. |
| 6 | Customer Account | **PARTIAL** | Yes | Yes | Yes (COM-2B) | N/A | Account orders/detail/ownership PASS on isolated stack. Timed session clock expiry PARTIAL. |
| 7 | Orders | **PARTIAL** | Yes | Yes | Yes (COM/fulfillment) | Courier **BLOCKED** | Staff allocate→deliver + customer visibility evidenced. Live courier register **BLOCKED** (SHIP-FINAL). |
| 8 | Inventory | **PARTIAL** | Yes | Yes | PARTIAL | N/A | Reservations, movements, warehouses APIs + COM/CAT tests. Not all admin inventory journeys re-browsered. |
| 9 | Shipping & Returns | **PARTIAL** | Yes | Yes | PARTIAL | Courier **BLOCKED** | Zone rates, sandbox courier, returns authorize→refund (COM-2B) PASS mocked. Pathao/Steadfast live **BLOCKED**. Admin shipping settings PASS. |
| 10 | AI Shopping Assistant | **PARTIAL** | Yes | Yes (AI-1) | PARTIAL | OpenAI **BLOCKED**/UNVERIFIED | Sandbox grounded chat PASS. Live model requires credentials; AI-1E shared catalog empty **BLOCKED** for shared browser product QA. |
| 11 | AI Semantic Search | **PARTIAL** | Intent + MySQL/Meilisearch hooks | Lexical PASS | Lexical PASS (AI-2C.3) | Meilisearch **UNVERIFIED** | **AI-2C.3 explicitly: semantic/hybrid vector search not implemented.** Do not treat lexical as live semantic. |
| 12 | AI Product Description | **PARTIAL** | Yes | Refusal paths | No | OpenAI **BLOCKED** | Staff `ai-suggest` refuses without key; no verified live generation. |
| 13 | SEO | **PARTIAL** | CMS SEO fields/admin | Partial | Partial | N/A | CMS SEO surfaces exist; sitemap/canonical/social tags not fully re-verified page-by-page. |
| 14 | GA4 & Meta CAPI | **MISSING** | None found under `backend/app` | — | — | — | Needs consent + Measurement Protocol / CAPI clients. |
| 15 | Coupons & Flash Sales | **PARTIAL** | Yes | Yes | Coupons yes (SF-2) | N/A | Admin promotions + live coupon on COD path. Deals/flash storefront surfaces may still touch design fixtures. |
| 16 | AI Review Summary | **MISSING** | Review moderation only | — | — | — | No summary service under AI services. |
| 17 | AI Forecasting | **MISSING** | Alerts ≠ forecast | — | — | — | No forecast model/admin. |
| 18 | AI Visual Search | **MISSING** | UI disabled / no backend | — | — | — | Explicitly out of AI-1 scope; no embedding provider. |
| 19 | Personalized Recommendations | **PARTIAL** | Yes (catalog-grounded) | Partial | Unverified SF | Sandbox only | Not a learned recommender; sandbox/catalog filters. |
| 20 | Abandoned Cart | **PARTIAL** | Staff list/mark | Partial | No | Mail/SMS **UNVERIFIED** | No verified scheduled sender; queue often database driver. |
| 21 | Loyalty & Referral | **PARTIAL** | Services + admin | Partial | Storefront unproven | N/A | Earn/redeem/referral links not storefront-proven. |
| 22 | CRM Segmentation | **PARTIAL** | Segments API + admin | Partial | Partial | N/A | Rule segments; not full CDP/campaign send. |
| 23 | Campaign Analytics | **PARTIAL** | Analytics APIs + admin | Partial | Partial | N/A | Aggregates exist; production dataset/live dashboards unproven. |
| 24 | Multi-Warehouse | **PARTIAL** | Warehouses/transfers | Partial | Partial | N/A | Model exists; multi-warehouse ops not fully acceptance-certified. |
| 25 | B2B Pricing | **PARTIAL** | Staff B2B APIs | Partial | Storefront fixture | N/A | `corporate.ts` still fixture-sourced. |
| 26 | POS | **PARTIAL** | Staff POS + F1.3 | Partial | Device uncertified | N/A | Register/sale/return services; not device-certified. |
| 27 | PWA | **MISSING** | No manifest/SW found | — | — | — | Installable offline shell absent. |
| 28 | International Currency | **MISSING** | BDT default only | — | — | — | `currency_code` stored; no FX service/switcher. |
| 29 | AI Fraud Scoring | **MISSING** | None found | — | — | — | No score/rules/review queue. |

### Original 29 counts

| COMPLETE | PARTIAL | MISSING | BLOCKED* | UNVERIFIED* |
| ---: | ---: | ---: | ---: | ---: |
| **0** | **22** | **7** | **0 primary** | **0 primary** |

\*Live payment/courier/OpenAI/Meilisearch appear as **secondary blockers** on PARTIAL features (#5, #7, #9, #10, #11, #12), not as the feature’s sole status.

---

## 2. Omnichannel inbox & AI reply modes

| Capability | Status | Evidence | Gaps |
| --- | --- | --- | --- |
| Website inbox | **PARTIAL** | Phase 18 CRM; `WebsiteChannelProvider`; admin inbox | Browser ops not fully re-certified this audit |
| Facebook Messenger | **BLOCKED** | `ChannelProviderManager::liveOrUnavailable` → always `UnavailableLiveChannelProvider` | Official adapter + credentials; readiness flag discarded |
| Instagram Messaging | **BLOCKED** | Same | Same |
| WhatsApp Business | **BLOCKED** | Same (token + phone id still unavailable provider) | Cloud API send/receive adapter |
| LinkedIn Messaging | **MISSING** | Not in `CrmChannel` | No official messaging adapter in codebase |
| TikTok Messaging | **MISSING** | Not in channel enum | No adapter |
| AI mode: Automatic | **PARTIAL** | Conversation `ai-mode`; sandbox assistant | Cannot auto-send on blocked social channels; live auto unproven |
| AI mode: Approval required | **PARTIAL** | Approve/reject suggestion routes + admin | Not proven against live provider suggestions |
| AI mode: Human only | **PARTIAL** | Staff reply + handoff | Website workable; social blocked |
| Provider capability / permission verification | **PARTIAL** | Config readiness checks + consent gates | Live send never enabled in code path |

### Omnichannel counts (9 rows above)

| PARTIAL | MISSING | BLOCKED |
| ---: | ---: | ---: |
| **5** | **2** | **3** |

---

## 3. Cross-cutting security & integration risks

| Risk | Severity | Notes |
| --- | --- | --- |
| Live payments/courier unmarked as ready | High | PAY-FINAL / SHIP-FINAL: mocked PASS; live **BLOCKED** |
| Admin online paid override | Mitigated | Closed in PAY-FINAL (`online_provider_confirmation_required`) |
| Secrets in frontend | Mitigated if kept | Payment/AI keys must stay server env (PAY-1D settings confirm) |
| Fixture dual-path on storefront | Medium | Live flags off → OK; fixtures on → design/fake orders |
| Social “send” UX without delivery | High if mislabeled | Unavailable provider must stay honest |
| Lexical search marketed as semantic | Medium | AI-2C.3: semantic/hybrid **not implemented** |
| Database queue / no Redis | Medium | Abandoned cart, CAPI, heavy jobs unreliable |
| Shared MySQL empty / cookie coupling | Medium | AI-1E / release notes; blocks shared browser claims |
| bKash create `mode` | Medium | UNVERIFIED vs docs; do not guess-change |

---

## 4. External credential / dependency blockers

| Dependency | Blocks |
| --- | --- |
| SSLCommerz store id/password + public IPN URLs | Live card checkout, IPN E2E |
| bKash app keys + mode confirmation | Live wallet checkout |
| Pathao / Steadfast API + webhooks | Live courier booking/tracking |
| OpenAI (or approved) API key | Live assistant / description generation |
| Meilisearch (optional) + vectors | True semantic/hybrid search |
| WhatsApp / Messenger / Instagram tokens + official adapters | Omnichannel social delivery |
| GA4 / Meta Pixel + CAPI tokens + consent | Measurement (#14) |
| SMTP / SMS providers | Abandoned-cart and notification delivery |
| FX rate source | International currency (#28) |
| Visual embedding provider | Visual search (#18) |
| Production domain/TLS, object storage, Redis | Release ops (Checkpoint K) |

---

## 5. Preserve (do not rebuild)

- Live cart/checkout/COD path (`live/*` APIs) when fixtures off  
- Catalog PIM + CAT/COM acceptance evidence  
- Lexical search overlay (AI-2C.3)  
- Payment adapters + PAY-FINAL override hardening (mocked)  
- Shipping zones/settings + sandbox courier (mocked)  
- CRM website channel + consent model  
- Sandbox AI default / credential refusal for product copy  
- `/Design` immutable; Apache `:8001` + `Env::disablePutenv()` constraints  

---

## 6. Prioritized checkpoints (dependencies → acceptance)

| ID | Checkpoint | Depends on | Acceptance criteria (exit) |
| --- | --- | --- | --- |
| **CRED-0** | Credential & provider board | — | Written inventory of payment, courier, OpenAI, Meilisearch, WhatsApp/IG/FB, GA4/CAPI, mail; owners; no secrets in repo |
| **WISH-1** | Wishlist API + storefront persistence | Cart APIs | Guest/customer wishlist CRUD; merge on login; no fixture badge as source of truth; focused tests |
| **PAY-LIVE-1** | Authorized merchant sandbox E2E | CRED-0 (SSL/bKash) | Real sandbox success/fail/cancel/IPN/refund; bKash mode confirmed; still `*_SANDBOX=true` |
| **SHIP-LIVE-1** | Authorized courier sandbox E2E | CRED-0 | Register + webhook/poll on one courier; inventory unchanged |
| **CMS-SF-1** | Fixture-free homepage/journal | CMS APIs | Homepage/journal empty or CMS-only; no Design product bleed when live flags on |
| **AI-LIVE-1** | Live assistant + description with key | CRED-0 OpenAI | Flagged live calls; sandbox fallback; usage rows; no invented catalog facts |
| **SEARCH-SEM-1** | True semantic/hybrid (optional) | Meilisearch/vectors | Distinct from lexical; labeled; classic fallback remains |
| **MEAS-1** | GA4 + Meta CAPI + consent | CRED-0 | Server-side events; consent gate; no PII leakage |
| **CRM-LIVE-1** | Replace `UnavailableLiveChannelProvider` for one channel | CRED-0 + official docs | Real send/receive; consent; AI modes respected |
| **LOY-1** | Storefront loyalty/referral | Loyalty APIs | Earn on delivered; redeem at checkout; referral link |
| **ABANDON-1** | Abandoned-cart sender | Queue/mail | Scheduled job; sandboxed mail proof |
| **B2B-SF-1** | Corporate storefront on APIs | B2B APIs | Remove `corporate.ts` fixture source |
| **POS-DEV-1** | POS device acceptance | POS APIs | One register E2E on target hardware |
| **PWA-1** | Manifest + offline shell | Storefront | Installable; offline shell; no fake stock/price |
| **FX-1** | Multi-currency | FX source | Rate fetch; rounding; display switcher |
| **ADV-AI-1** | Review summary / forecast / visual / fraud | Providers as needed | Each as separate mini-checkpoint; never invent live scores |
| **REL-FINAL** | Full-roadmap acceptance | All above | Matrix all COMPLETE or accepted PARTIAL with written waivers; **then** launch decision |

**Recommended next checkpoint:** **CRED-0** (parallel) + **WISH-1** (first buildable gap with no external secrets). Do **not** start social adapters or live payment flips without CRED-0 evidence.

---

## 7. Combined count summary

| Scope | COMPLETE | PARTIAL | MISSING | BLOCKED |
| --- | ---: | ---: | ---: | ---: |
| Original 29 | 0 | 22 | 7 | 0* |
| Omnichannel + AI modes (9) | 0 | 5 | 2 | 3 |
| **Total tracked (38)** | **0** | **27** | **9** | **3** |

\*Live blockers remain embedded inside several PARTIAL commerce/AI features.

---

## STOP

ROADMAP-0 complete. Read-only. **Public launch: NOT READY.**
