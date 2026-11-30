# ROADMAP-1 — Full 29-Feature Completion & Gap Re-Audit

**Date:** 2026-11-23  
**Mode:** READ-ONLY (reports-first; implementation checked only where status changed)  
**Baselines:** `roadmap-0-gap-audit.md`, `cred-0-provider-readiness.md`, checkpoint reports WISH-1 → OMNI-1  
**Decision preserved:** **No MVP / no partial public launch**  
**Public launch:** **NOT READY**

### Status keys

| Axis | Values |
| --- | --- |
| **Code** | COMPLETE / PARTIAL / MISSING |
| **Acceptance** | PASS / PARTIAL / BLOCKED / NOT RUN |
| Evidence | Auto = focused automated tests · Browser = E2E · Live = real external provider |

---

## 1. Original 29 features (reconciled)

| # | Feature | ROADMAP-0 | Code now | Acceptance | Auto | Browser | Live | Evidence / remaining gap |
|---:|---|---|---|---|---|---|---|---|
| 1 | Homepage & CMS | PARTIAL | **COMPLETE** | **PARTIAL** | Yes (CMS-SF-1) | PARTIAL | N/A | CMS-SF-1: published homepage maps; fixture bleed closed when live flags off. Full page SEO/social not re-browsered. |
| 2 | Catalog & Variants | PARTIAL | **PARTIAL** | **PARTIAL** | Yes (CAT/COM) | Yes (prior) | N/A | Strong PIM; fixture helpers may remain as fallback. |
| 3 | Filters | PARTIAL | **PARTIAL** | **PARTIAL** | Yes | Yes (AI-2C.3) | N/A | Facets + lexical/hybrid overlay; not every merchandising surface proven. |
| 4 | Cart & Wishlist | PARTIAL | **COMPLETE** | **PARTIAL** | Yes (WISH-1) | SKIPPED | N/A | WISH-1: wishlist API + sync; cart live path prior. Browser E2E skipped. |
| 5 | Checkout | PARTIAL | **PARTIAL** | **BLOCKED**\* | Yes | COD prior; online mocked | **BLOCKED** | COD + sandbox pay mocked PASS. Real SSLCommerz/bKash need PAY-LIVE-1. |
| 6 | Customer Account | PARTIAL | **PARTIAL** | **PARTIAL** | Yes | Prior COM | N/A | Ownership PASS historically; session-clock PARTIAL. |
| 7 | Orders | PARTIAL | **PARTIAL** | **BLOCKED**\* | Yes | Prior COM | Courier **BLOCKED** | Fulfillment stack exists; live courier SHIP-LIVE-1. Fraud panel advisory only (AI-FRAUD-1). |
| 8 | Inventory | PARTIAL | **PARTIAL** | **PARTIAL** | Yes | PARTIAL | N/A | Reservations/warehouses; not all admin journeys re-browsered. |
| 9 | Shipping & Returns | PARTIAL | **PARTIAL** | **BLOCKED**\* | Yes | PARTIAL | Courier **BLOCKED** | Zones + sandbox courier + returns mocked. Pathao/Steadfast live blocked. |
| 10 | AI Shopping Assistant | PARTIAL | **PARTIAL** | **BLOCKED**\* | Yes (AI-1) | PARTIAL | OpenAI **BLOCKED** | Sandbox grounded chat. AI-LIVE-1 required for live model. |
| 11 | AI Semantic Search | PARTIAL | **COMPLETE** | **PARTIAL** | Yes (AI-SEM-1) | NOT RUN | Neural **UNVERIFIED** | Local hybrid vectors when enabled; default lexical. OpenAI embeddings refused. |
| 12 | AI Product Description | PARTIAL | **PARTIAL** | **BLOCKED**\* | Refusal paths | No | OpenAI **BLOCKED** | Staff suggest refuses without key; no live generation evidence. |
| 13 | SEO | PARTIAL | **PARTIAL** | **PARTIAL** | Partial | Partial | N/A | CMS SEO fields; sitemap/canonical/social not fully re-verified. |
| 14 | GA4 & Meta CAPI | MISSING | **COMPLETE** | **PARTIAL** | Yes (TRACK-1/LIVE-1) | SKIPPED | **UNVERIFIED** | Mock default; live HTTP adapters gated. Real GA4/Meta delivery not run. |
| 15 | Coupons & Flash Sales | PARTIAL | **PARTIAL** | **PARTIAL** | Yes | Coupons prior | N/A | Live coupon on COD; deals/flash surfaces may still touch fixtures. |
| 16 | AI Review Summary | MISSING | **COMPLETE** | **PARTIAL** | Yes (AI-REV-1) | SKIPPED | LLM **UNVERIFIED** | Local deterministic summaries; OpenAI path unauthorized. |
| 17 | AI Forecasting | MISSING | **COMPLETE** | **PARTIAL** | Yes (AI-FCST-1) | SKIPPED | N/A | SMA demand advisory; not a confidence claim. |
| 18 | AI Visual Search | MISSING | **COMPLETE** | **PARTIAL** | Yes (AI-VIS-1) | SKIPPED | Neural **UNVERIFIED** | Local hist-edge search; CLIP/neural unwired. |
| 19 | Personalized Recommendations | PARTIAL | **PARTIAL** | **PARTIAL** | Partial | Unverified SF | Sandbox | Catalog-grounded; not a learned recommender. |
| 20 | Abandoned Cart | PARTIAL | **PARTIAL** | **BLOCKED**\* | Partial | No | Mail **UNVERIFIED** | Staff list/mark only. No ABANDON-1 scheduled sender evidence. |
| 21 | Loyalty & Referral | PARTIAL | **COMPLETE** | **PARTIAL** | Yes (LOY-1/1.1) | SKIPPED | N/A | Earn/redeem/referral + checkout UI. Browser E2E skipped. |
| 22 | CRM Segmentation | PARTIAL | **PARTIAL** | **PARTIAL** | Partial | Partial | N/A | Rule segments; not full CDP/campaign send. |
| 23 | Campaign Analytics | PARTIAL | **PARTIAL** | **PARTIAL** | Partial | Partial | N/A | Aggregates exist; prod dashboards unproven. |
| 24 | Multi-Warehouse | PARTIAL | **PARTIAL** | **PARTIAL** | Partial | Partial | N/A | Model/transfers exist; ops acceptance incomplete. |
| 25 | B2B Pricing | PARTIAL | **COMPLETE** | **PARTIAL** | Yes (B2B-SF-1) | NOT RUN | N/A | Storefront PDP/cart/checkout use `CorporatePricingService`. |
| 26 | POS | PARTIAL | **COMPLETE** | **PARTIAL** | Yes (POS-DEV-1) | Device **NOT RUN** | N/A | Cash POS + shared inventory hardened; hardware uncertified. |
| 27 | PWA | MISSING | **COMPLETE** | **PARTIAL** | Unit (cache policy) | Install **UNVERIFIED** | N/A | Manifest + prod SW + offline shell. Real HTTPS install not verified. |
| 28 | International Currency | MISSING | **COMPLETE** | **PARTIAL** | Yes (FX-1) | NOT RUN | FX feed **UNVERIFIED** | Display FX; BDT settlement locked; mock rates. |
| 29 | AI Fraud Scoring | MISSING | **COMPLETE** | **PARTIAL** | Yes (AI-FRAUD-1) | NOT RUN | Accuracy **UNVERIFIED** | Advisory triage only; no auto-reject. |

\*Acceptance **BLOCKED** = primary launch path blocked on credentials/live provider (not “code missing”).

### Original 29 counts (Code)

| COMPLETE | PARTIAL | MISSING |
| ---: | ---: | ---: |
| **13** | **16** | **0** |

ROADMAP-0 had **0 / 22 / 7**. All seven former MISSING items (#14, #16–18, #27–29) now have COMPLETE code for sandbox/mock scope. Several PARTIAL items closed primary storefront gaps (#1, #4, #11, #21, #25, #26).

### Original 29 counts (Acceptance)

| PASS | PARTIAL | BLOCKED | NOT RUN |
| ---: | ---: | ---: | ---: |
| **0** | **22** | **7** | **0** |

No feature has full launch acceptance (browser + live where required). BLOCKED acceptance: #5, #7, #9, #10, #12, #20 (+ courier/payment/OpenAI/mail). Remaining acceptance PARTIAL due to skipped browser E2E, mock-only providers, or incomplete surface coverage.

---

## 2. Omnichannel & AI reply modes (reconciled)

CRED-0 corrected ROADMAP-0 heading to **10** capabilities. OMNI-1 changed WA/Messenger/IG from “missing adapter” to “adapter ready / live unverified”.

| Capability | ROADMAP-0 | Code now | Acceptance | Notes |
| --- | --- | --- | --- | --- |
| Website inbox | PARTIAL | **COMPLETE** | **PARTIAL** | First-party; CrmOmnichannelTest PASS; browser ops not re-certified |
| Facebook Messenger | BLOCKED (no adapter) | **COMPLETE** (mock-gated) | **BLOCKED** live | OMNI-1 adapter; needs Meta creds + HTTPS + `CRM_LIVE_SENDS_AUTHORIZED` |
| Instagram Messaging | BLOCKED | **COMPLETE** (mock-gated) | **BLOCKED** live | Same |
| WhatsApp Business | BLOCKED | **COMPLETE** (mock-gated) | **BLOCKED** live | Same |
| LinkedIn Messaging | MISSING | **COMPLETE** (explicit unavailable) | **BLOCKED** (provider restriction) | `RestrictedChannelProvider` — not a build gap |
| TikTok Messaging | MISSING | **COMPLETE** (explicit unavailable) | **BLOCKED** (provider restriction) | Same |
| AI Automatic | PARTIAL | **PARTIAL** | **PARTIAL** | Social auto-send blocked unless `CRM_LIVE_AUTO_REPLIES_AUTHORIZED` |
| AI Approval required | PARTIAL | **COMPLETE** | **PARTIAL** | Approve/reject + website evidenced |
| AI Human only | PARTIAL | **COMPLETE** | **PARTIAL** | Handoff evidenced; social live unproven |
| Provider capability verification | PARTIAL | **COMPLETE** | **PARTIAL** | Staff `/crm/channels/readiness`; secrets withheld |

### Omnichannel counts (10)

| Code COMPLETE | Code PARTIAL | Code MISSING |
| ---: | ---: | ---: |
| **9** | **1** (AI Automatic) | **0** |

| Acceptance PARTIAL | Acceptance BLOCKED |
| ---: | ---: |
| **5** (website; AI approval; AI human-only; readiness; AI automatic sandbox) | **5** (WA/Messenger/IG live; LinkedIn; TikTok) |

**Distinction:** LinkedIn/TikTok = **provider restriction** (explicit unavailable — not unfinished adapters). WA/Messenger/IG = **credentials + live verification** (OMNI-1 adapters present; mock default).

---

## 3. Checkpoint reconciliation (ROADMAP-0 plan → done)

| Checkpoint | Status | Impact on 29 / omni |
| --- | --- | --- |
| CRED-0 | **DONE** (board) | Owners/prereqs documented |
| WISH-1 | **DONE** PASS | #4 wishlist code COMPLETE |
| CMS-SF-1 | **DONE** PASS | #1 homepage CMS COMPLETE |
| LOY-1 / LOY-1.1 | **DONE** PASS | #21 COMPLETE |
| B2B-SF-1 | **DONE** PASS | #25 COMPLETE |
| PWA-1 | **DONE** PASS | #27 COMPLETE |
| POS-DEV-1 | **DONE** PASS | #26 COMPLETE (device lab open) |
| TRACK-1 / TRACK-LIVE-1 | **DONE** PASS | #14 COMPLETE (live UNVERIFIED) |
| AI-SEM-1 | **DONE** PASS | #11 COMPLETE (local hybrid) |
| AI-REV-1 | **DONE** PASS | #16 COMPLETE |
| AI-FCST-1 | **DONE** PASS | #17 COMPLETE |
| AI-VIS-1 | **DONE** PASS | #18 COMPLETE (non-neural) |
| AI-FRAUD-1 | **DONE** PASS | #29 COMPLETE (advisory) |
| FX-1 | **DONE** PASS | #28 COMPLETE (mock rates) |
| OMNI-1 | **DONE** PASS | Social adapters; LI/TT restricted |
| PAY-LIVE-1 | **NOT DONE** | #5 live still BLOCKED |
| SHIP-LIVE-1 | **NOT DONE** | #7/#9 live still BLOCKED |
| AI-LIVE-1 | **NOT DONE** | #10/#12 live still BLOCKED |
| CRM-LIVE-1 | **SUPERSEDED by OMNI-1 foundation**; live Meta still open | Needs creds + authorized sends |
| ABANDON-1 | **NOT DONE** | #20 still PARTIAL |
| SEARCH-SEM-1 (as named in R0) | Largely covered by **AI-SEM-1** | Neural/OpenAI embeddings still open |
| ADV-AI-1 | Split into AI-REV/FCST/VIS/FRAUD | **DONE** as separate checkpoints |
| REL-FINAL | **NOT DONE** | Launch gate |

---

## 4. Remaining functional gaps (code / product)

| Area | Gap | Suggested checkpoint |
| --- | --- | --- |
| Abandoned cart | No verified scheduled mail/SMS sender | **ABANDON-1** |
| SEO | Sitemap/canonical/OG not fully certified | **SEO-1** |
| Recommendations | Not learned; storefront placement weak | **REC-1** (optional) |
| Campaigns / CRM send | Segmentation ≠ campaign delivery | **CRM-CAMP-1** |
| Checkout dual paths | Fixture/design checkout when flags on | **SF-HARDEN-1** |
| Catalog fixtures | Fallback helpers remain | **CAT-CLEAN-1** |
| Multi-warehouse ops | Acceptance incomplete | **WH-OPS-1** |
| Flash/deals surfaces | Possible fixture bleed | Bundle with SF-HARDEN-1 |
| AI description live | Still refusal-only | **AI-LIVE-1** |
| Neural search/visual | Local only | Optional vendor after AI-LIVE / CLIP |
| POS hardware | Device lab | **POS-HW-1** |
| Omnichannel live | Mock only | **CRM-LIVE-1** (send/receive against Meta sandbox) |

---

## 5. Unresolved cross-cutting gaps

| Domain | Gap | Severity |
| --- | --- | --- |
| Commerce | Live pay/courier unmarked; bKash `mode` UNVERIFIED | High |
| Security | Live social/auto-reply must stay gated; no secret UI | Medium (controls exist) |
| Privacy | Consent gates for tracking/CRM; retention prune methods exist but scheduling uneven | Medium |
| Migration | Isolated SQLite fixtures in tests; shared MySQL empty cases (AI-1E) | Medium |
| Infrastructure | Public HTTPS, Redis queue, object storage, SMTP | High for launch |
| Performance | Meilisearch/ANN scale, queue workers, SW cache on HTTPS | Medium / UNVERIFIED |
| Accuracy claims | Fraud, FX, neural AI, visual, GA4/Meta live all **UNVERIFIED** | High if oversold |

---

## 6. Launch-blocker list (owners · prerequisites · evidence)

| ID | Blocker | Owner | Prerequisites | Acceptance evidence |
| --- | --- | --- | --- | --- |
| L1 | Live payment sandbox E2E | Finance / DevOps | SSLCommerz + bKash sandbox creds; HTTPS IPN; bKash mode written | PAY-LIVE-1 report: success/fail/cancel/IPN/refund |
| L2 | Live courier sandbox E2E | Ops / DevOps | One of Pathao/Steadfast sandbox + webhook URL | SHIP-LIVE-1: register + status; inventory unchanged |
| L3 | Live OpenAI assistant/description | AI / Eng | `OPENAI_API_KEY` + `AI_LIVE_CALLS_AUTHORIZED` | AI-LIVE-1: usage rows; no invented catalog facts |
| L4 | Live GA4/Meta delivery | Marketing / Eng | Measurement IDs + CAPI token; `TRACKING_LIVE_*` | DebugView / Test Events + delivery logs sans PII |
| L5 | Live Meta messaging | CRM / Eng | Meta Business review; WA/IG/Messenger tokens; HTTPS webhooks; `CRM_LIVE_SENDS_AUTHORIZED` | CRM-LIVE-1: inbound+outbound sandbox; consent; AI modes |
| L6 | Abandoned-cart mail | Growth / DevOps | SMTP (+ Redis preferred) | ABANDON-1: scheduled send proof (sandbox mailbox) |
| L7 | Production infra | DevOps | TLS `APP_URL`, storage, Redis, CMS revalidate pair | Ops checklist + REL-FINAL |
| L8 | Full-roadmap acceptance | Eng / Product | All material gaps CLOSED or **written waivers** | REL-FINAL matrix; **then** launch decision |
| L9 | Provider restrictions (non-build) | Product | N/A | LinkedIn/TikTok stay unavailable — document in launch notes |

**Do not launch** while L1–L8 open (unless Product issues explicit written waivers — current decision: **no waivers for public launch**).

---

## 7. Dependency-aware sequence to finish remaining work

1. **ABANDON-1** — scheduled recovery mail (SMTP; prefer Redis queue) — buildable with mail creds  
2. **SEO-1** — sitemap/canonical/OG certification on live CMS pages  
3. **SF-HARDEN-1** — fixture-free checkout/deals/catalog fallbacks when live flags on  
4. **PAY-LIVE-1** — when payment sandbox + HTTPS ready  
5. **SHIP-LIVE-1** — when one courier sandbox ready  
6. **AI-LIVE-1** — when OpenAI authorized  
7. **CRM-LIVE-1** — Meta sandbox send/receive on one channel (OMNI-1 adapters exist)  
8. **TRACK live verify** — ops sign-off after TRACK-LIVE-1 (not new code)  
9. **FX live verify** / **neural AI optional** — only after vendor rates/embeddings chosen  
10. **POS-HW-1** / **WH-OPS-1** / **REC-1** / **CRM-CAMP-1** — as capacity  
11. **REL-FINAL** — full matrix; **Public launch decision only here**

**Recommended next checkpoint:** **ABANDON-1** (highest remaining product gap with no Meta/payment dependency if SMTP available) **in parallel with** Finance/DevOps executing **PAY-LIVE-1** / **SHIP-LIVE-1** credential onboarding from CRED-0.

---

## 8. Summary counts

| Scope | Code COMPLETE | Code PARTIAL | Code MISSING |
| --- | ---: | ---: | ---: |
| Original 29 | **13** | **16** | **0** |
| Omnichannel capabilities (10) | **9** | **1** | **0** |

| Scope | Acceptance PASS | PARTIAL | BLOCKED | NOT RUN |
| --- | ---: | ---: | ---: | ---: |
| Original 29 | **0** | **22** | **7** | **0** |

| ROADMAP-0 → ROADMAP-1 delta (29 Code) | |
| --- | --- |
| MISSING eliminated | **7 → 0** |
| COMPLETE gained | **0 → 13** |
| Still PARTIAL | **16** |

**Public launch: NOT READY** — no MVP; finish remaining code gaps + clear L1–L8 live/infra blockers via REL-FINAL.

---

## STOP

ROADMAP-1 complete. Read-only. **Public launch: NOT READY.**
