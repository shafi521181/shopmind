# ROADMAP-2 — Final 29-Feature Code Gap Reconciliation

**Date:** 2026-11-23  
**Mode:** READ-ONLY (checkpoint reports first; implementation inspected only for fixture/discrepancy confirmation)  
**Baselines:** `roadmap-1-gap-reaudit.md` + ABANDON-1 / ABANDON-1.1 / SEO-FINAL / REC-FINAL / OPS-FINAL (+ prior WISH→OMNI reports as needed)  
**Decision preserved:** **No MVP / no partial public launch**  
**Public launch:** **NOT READY**

### Status keys

| Axis | Values |
| --- | --- |
| **Code** | COMPLETE / PARTIAL / MISSING |
| **Acceptance** | PASS / PARTIAL / BLOCKED / NOT RUN |
| Evidence | Auto = focused tests · Browser = E2E · Live = real external provider (never treat mock as live PASS) |

---

## 1. ROADMAP-1 → ROADMAP-2 delta (post-checkpoint)

| Checkpoint | Feature impact | Code move |
| --- | --- | --- |
| ABANDON-1 + 1.1 | #20 Abandoned Cart | PARTIAL → **COMPLETE** (mock sender + SF recover UX) |
| SEO-FINAL | #13 SEO | PARTIAL → **COMPLETE** (technical storefront SEO) |
| REC-FINAL | #19 Recommendations; #23 Campaign Analytics | PARTIAL → **COMPLETE** (deterministic + attribution) |
| OPS-FINAL | #8 Inventory; #24 Multi-Warehouse; reinforces #26 POS | #8/#24 PARTIAL → **COMPLETE**; POS hardware still open |

Unchanged since ROADMAP-1: #1–7, #9–12, #14–18, #21–22, #25–29 (except notes). Omnichannel matrix unchanged (OMNI-1). Live providers still **UNVERIFIED**.

---

## 2. Original 29 features (reconciled)

| # | Feature | R1 Code | Code now | Acceptance | Auto | Browser | Live | Evidence / remaining gap |
|---:|---|---|---|---|---|---|---|---|
| 1 | Homepage & CMS | COMPLETE | **COMPLETE** | **PARTIAL** | Yes | PARTIAL | N/A | CMS-SF-1; browser SEO/social not re-run |
| 2 | Catalog & Variants | PARTIAL | **PARTIAL** | **PARTIAL** | Yes | Prior | N/A | PIM strong; `USE_CATALOG_FIXTURES` / fallback helpers remain → **CAT-CLEAN-1** |
| 3 | Filters | PARTIAL | **PARTIAL** | **PARTIAL** | Yes | Prior | N/A | Facets + hybrid; not every merchandising surface → tighten with CAT-CLEAN-1 / browser |
| 4 | Cart & Wishlist | COMPLETE | **COMPLETE** | **PARTIAL** | Yes | SKIPPED | N/A | WISH-1; browser E2E skipped |
| 5 | Checkout | PARTIAL | **PARTIAL** | **BLOCKED**\* | Yes | COD prior | **BLOCKED** | COD + sandbox mocked. Dual fixture paths when flags on (**SF-HARDEN-1**). Live pay → **PAY-LIVE-1** |
| 6 | Customer Account | PARTIAL | **PARTIAL** | **PARTIAL** | Yes | Prior | N/A | Ownership OK historically; session-clock / full account browser incomplete |
| 7 | Orders | PARTIAL | **PARTIAL** | **BLOCKED**\* | Yes | Prior | Courier **BLOCKED** | Fulfillment code exists; live courier **SHIP-LIVE-1**. Fraud advisory only |
| 8 | Inventory | PARTIAL | **COMPLETE** | **PARTIAL** | Yes (OPS-FINAL) | NOT RUN | N/A | Reservations/ledger/RBAC hardened; browser Admin journeys + MySQL multi-worker soak open |
| 9 | Shipping & Returns | PARTIAL | **PARTIAL** | **BLOCKED**\* | Yes | PARTIAL | Courier **BLOCKED** | Zones + sandbox courier + returns; Pathao/Steadfast live → **SHIP-LIVE-1** |
| 10 | AI Shopping Assistant | PARTIAL | **PARTIAL** | **BLOCKED**\* | Yes | PARTIAL | OpenAI **BLOCKED** | Sandbox grounded; live model → **AI-LIVE-1** |
| 11 | AI Semantic Search | COMPLETE | **COMPLETE** | **PARTIAL** | Yes | NOT RUN | Neural **UNVERIFIED** | Local hybrid; OpenAI embeddings refused |
| 12 | AI Product Description | PARTIAL | **PARTIAL** | **BLOCKED**\* | Refusal | No | OpenAI **BLOCKED** | Staff suggest refuses without key → **AI-LIVE-1** |
| 13 | SEO | PARTIAL | **COMPLETE** | **PARTIAL** | Yes (SEO-FINAL) | NOT RUN | N/A | Canonicals/sitemap/JSON-LD PASS (auto). Prod HTTPS + Search Console ops open |
| 14 | GA4 & Meta CAPI | COMPLETE | **COMPLETE** | **PARTIAL** | Yes | SKIPPED | **UNVERIFIED** | Mock default; live adapters gated → **TRACK-LIVE-VERIFY** |
| 15 | Coupons & Flash Sales | PARTIAL | **PARTIAL** | **PARTIAL** | Yes | Coupons prior | N/A | Live coupon COD; deals/flash may fixture-bleed → **SF-HARDEN-1** |
| 16 | AI Review Summary | COMPLETE | **COMPLETE** | **PARTIAL** | Yes | SKIPPED | LLM **UNVERIFIED** | Local deterministic; OpenAI unauthorized |
| 17 | AI Forecasting | COMPLETE | **COMPLETE** | **PARTIAL** | Yes | SKIPPED | N/A | SMA advisory |
| 18 | AI Visual Search | COMPLETE | **COMPLETE** | **PARTIAL** | Yes | SKIPPED | Neural **UNVERIFIED** | Local hist-edge; CLIP unwired |
| 19 | Personalized Recommendations | PARTIAL | **COMPLETE** | **PARTIAL** | Yes (REC-FINAL) | NOT RUN | Sandbox | Deterministic catalog ranking; no learned embeddings |
| 20 | Abandoned Cart | PARTIAL | **COMPLETE** | **PARTIAL**† | Yes (ABANDON-1/1.1) | NOT RUN | SMTP **UNVERIFIED** | Mock sender + recover UX PASS; real mailbox not proven |
| 21 | Loyalty & Referral | COMPLETE | **COMPLETE** | **PARTIAL** | Yes | SKIPPED | N/A | LOY-1/1.1; browser skipped |
| 22 | CRM Segmentation | PARTIAL | **PARTIAL** | **PARTIAL** | Partial | Partial | N/A | Rule segments ≠ campaign delivery → **CRM-CAMP-1** |
| 23 | Campaign Analytics | PARTIAL | **COMPLETE** | **PARTIAL** | Yes (REC-FINAL) | NOT RUN | N/A | Per-campaign attribution BDT; impressions/ROAS unavailable (honest) |
| 24 | Multi-Warehouse | PARTIAL | **COMPLETE** | **PARTIAL** | Yes (OPS-FINAL) | NOT RUN | Prod concurrency **UNVERIFIED** | Transfers/shortfall/audit; browser + soak open |
| 25 | B2B Pricing | COMPLETE | **COMPLETE** | **PARTIAL** | Yes | NOT RUN | N/A | B2B-SF-1 storefront pricing |
| 26 | POS | COMPLETE | **COMPLETE** | **PARTIAL** | Yes | Device **NOT RUN** | N/A | Cash POS + shared inventory; **POS-HW-1** |
| 27 | PWA | COMPLETE | **COMPLETE** | **PARTIAL** | Unit | Install **UNVERIFIED** | N/A | Manifest/SW; real HTTPS install open |
| 28 | International Currency | COMPLETE | **COMPLETE** | **PARTIAL** | Yes | NOT RUN | FX feed **UNVERIFIED** | Display FX; BDT settlement; mock rates |
| 29 | AI Fraud Scoring | COMPLETE | **COMPLETE** | **PARTIAL** | Yes | NOT RUN | Accuracy **UNVERIFIED** | Advisory only; no auto-reject |

\*Acceptance **BLOCKED** = primary launch path blocked on live credentials/provider (not missing code).  
†#20: mock path accepted as code COMPLETE; live SMTP remains UNVERIFIED (not treated as live PASS). Launch still needs mailbox proof under INFRA / ops.

### Original 29 counts (Code)

| COMPLETE | PARTIAL | MISSING |
| ---: | ---: | ---: |
| **19** | **10** | **0** |

ROADMAP-1 was **13 / 16 / 0**. Delta: **+6 COMPLETE** (#8, #13, #19, #20, #23, #24).

### Original 29 counts (Acceptance)

| PASS | PARTIAL | BLOCKED | NOT RUN |
| ---: | ---: | ---: | ---: |
| **0** | **24** | **5** | **0** |

**BLOCKED:** #5 (pay), #7/#9 (courier), #10/#12 (OpenAI).  
No feature has full launch acceptance (browser + live where required). Mock ≠ live.

---

## 3. Omnichannel & AI reply modes (unchanged vs OMNI-1 / R1)

| Capability | Code | Acceptance | Notes |
| --- | --- | --- | --- |
| Website inbox | **COMPLETE** | **PARTIAL** | First-party; browser ops not re-certified |
| Facebook Messenger | **COMPLETE** (mock-gated) | **BLOCKED** live | Needs Meta creds + HTTPS + `CRM_LIVE_SENDS_AUTHORIZED` |
| Instagram Messaging | **COMPLETE** (mock-gated) | **BLOCKED** live | Same |
| WhatsApp Business | **COMPLETE** (mock-gated) | **BLOCKED** live | Same |
| LinkedIn Messaging | **COMPLETE** (explicit unavailable) | **BLOCKED** (restriction) | **Not** live messaging — provider restriction |
| TikTok Messaging | **COMPLETE** (explicit unavailable) | **BLOCKED** (restriction) | Same — do not treat as implemented live |
| AI Automatic | **PARTIAL** | **PARTIAL** | Social auto-send gated |
| AI Approval required | **COMPLETE** | **PARTIAL** | Evidenced on website path |
| AI Human only | **COMPLETE** | **PARTIAL** | Handoff evidenced; social live unproven |
| Provider capability verification | **COMPLETE** | **PARTIAL** | Readiness API; secrets withheld |

| Code COMPLETE | PARTIAL | MISSING |
| ---: | ---: | ---: |
| **9** | **1** | **0** |

| Acceptance PARTIAL | BLOCKED |
| ---: | ---: |
| **5** | **5** (WA/Messenger/IG live + LI + TT restrictions) |

---

## 4. Remaining code gaps (PARTIAL features — exact next action)

| # | Feature | Exact next action |
|---:|---|---|
| 2 | Catalog & Variants | **CAT-CLEAN-1** — remove/disable fixture fallbacks when live catalog flags on; assert no fixture bleed in listing/PDP |
| 3 | Filters | Bundle with CAT-CLEAN-1 + browser facet matrix on live catalog |
| 5 | Checkout | **SF-HARDEN-1** (fixture-free live checkout) then **PAY-LIVE-1** (real sandbox pay) |
| 6 | Customer Account | Account/session browser suite; close session-clock edge cases |
| 7 | Orders | **SHIP-LIVE-1** for courier; optional admin fulfillment browser pack |
| 9 | Shipping & Returns | **SHIP-LIVE-1** Pathao or Steadfast sandbox + webhook |
| 10 | AI Shopping Assistant | **AI-LIVE-1** with `OPENAI_API_KEY` + `AI_LIVE_CALLS_AUTHORIZED` |
| 12 | AI Product Description | Same **AI-LIVE-1** staff generation path |
| 15 | Coupons & Flash | **SF-HARDEN-1** — deals/flash on live promotions APIs only |
| 22 | CRM Segmentation | **CRM-CAMP-1** — segment → first-party campaign send (not Meta); keep consent |

**COMPLETE but acceptance-open (not code rebuild):** #1,4,8,11,13,14,16–21,23–29 — need browser/device/live verify per matrix, not new feature code.

**Gaps not covered by prior focused tests:** production multi-worker inventory soak; Admin WH/POS browser E2E; SF recover→checkout browser; Search Console crawl; live SMTP mailbox; Meta/GA4 DebugView; payment IPN on public HTTPS; courier webhooks; POS hardware; CRM social live send/receive.

---

## 5. External provider, infra, browser, security, performance, hardware

| Domain | Outstanding | Gate |
| --- | --- | --- |
| Payments | SSLCommerz + bKash sandbox creds; HTTPS IPN; bKash mode written | **PAY-LIVE-1** |
| Courier | Pathao/Steadfast sandbox + webhook URL | **SHIP-LIVE-1** |
| OpenAI | API key + live authorize flags | **AI-LIVE-1** |
| GA4 / Meta CAPI | Measurement IDs + CAPI token; `TRACKING_LIVE_*` | **TRACK-LIVE-VERIFY** |
| CRM Meta | Business review; WA/IG/Messenger tokens; HTTPS webhooks; send authorize | **CRM-LIVE** |
| Mail | SMTP + queue workers; abandon live authorize | Ops under **INFRA-FINAL** / mailbox proof |
| Infra | TLS `APP_URL`, Redis, object storage, CMS revalidate pair, workers | **INFRA-FINAL** |
| Browser | Storefront commerce + Admin WH/POS/analytics E2E | Packs before **REL-FINAL** |
| Security | Keep live social/auto-reply gated; no secrets in UI; consent retention scheduling | Continuous + REL-FINAL |
| Performance | Queue soak, SW on HTTPS, search scale | **REL-FINAL** |
| Hardware | Till / printer / drawer / scanner | **POS-HW-1** |
| Provider restriction | LinkedIn / TikTok | Document unavailable — not a build task |

---

## 6. Dependency-aware final acceptance sequence

| Order | Checkpoint | Can run now? | Requires |
| --- | --- | --- | --- |
| A | **SF-HARDEN-1** / **CAT-CLEAN-1** | **Yes** (no external creds) | Eng capacity |
| B | **CRM-CAMP-1** (first-party) | **Yes** (optional) | Eng; consent rules |
| 1 | **PAY-LIVE-1** | When sandbox + HTTPS ready | Payment creds + IPN URL |
| 2 | **SHIP-LIVE-1** | When one courier sandbox ready | Courier sandbox + webhook |
| 3 | **AI-LIVE-1** | When OpenAI authorized | `OPENAI_API_KEY` + live flags |
| 4 | **TRACK-LIVE-VERIFY** | After TRACK adapters + IDs | GA4/Meta creds; ops DebugView |
| 5 | **CRM-LIVE** | After Meta sandbox channel ready | Meta tokens + `CRM_LIVE_SENDS_AUTHORIZED` |
| 6 | **INFRA-FINAL** | Staging/prod prep anytime | TLS, Redis, storage, SMTP, workers |
| 7 | **POS-HW-1** | When devices available | Physical hardware lab |
| 8 | **REL-FINAL** | After material L-gates closed or **written waivers** | Full matrix; **launch decision only here** |

**Parallelism:** A/B (fixture harden + optional CRM-CAMP) **now**, while Finance/DevOps onboard PAY/SHIP creds. AI/TRACK/CRM live only after secrets. POS-HW independent of pay. REL-FINAL last.

**Recommended next checkpoint:** **PAY-LIVE-1** credential onboarding + **SF-HARDEN-1** in parallel (highest launch blockers remaining; ABANDON/SEO/REC/OPS code gaps closed).

---

## 7. Launch-blocker list (still open)

| ID | Blocker | Status |
| --- | --- | --- |
| L1 | Live payment sandbox E2E | **OPEN** → PAY-LIVE-1 |
| L2 | Live courier sandbox E2E | **OPEN** → SHIP-LIVE-1 |
| L3 | Live OpenAI | **OPEN** → AI-LIVE-1 |
| L4 | Live GA4/Meta delivery | **OPEN** → TRACK-LIVE-VERIFY |
| L5 | Live Meta messaging | **OPEN** → CRM-LIVE |
| L6 | Abandoned-cart real SMTP | **OPEN** (code ready; mailbox UNVERIFIED) |
| L7 | Production infra | **OPEN** → INFRA-FINAL |
| L8 | Full-roadmap acceptance | **OPEN** → REL-FINAL |
| L9 | LI/TikTok restrictions | Document only |

**Do not launch** while L1–L8 open (current decision: **no waivers**).

---

## 8. Summary counts

| Scope | Code COMPLETE | PARTIAL | MISSING |
| --- | ---: | ---: | ---: |
| Original 29 | **19** | **10** | **0** |
| Omnichannel (10) | **9** | **1** | **0** |

| Scope | Acceptance PASS | PARTIAL | BLOCKED | NOT RUN |
| --- | ---: | ---: | ---: | ---: |
| Original 29 | **0** | **24** | **5** | **0** |

| ROADMAP-1 → ROADMAP-2 (29 Code) | |
| --- | --- |
| COMPLETE | **13 → 19** (+6) |
| PARTIAL | **16 → 10** (−6) |
| MISSING | **0 → 0** |

**Public launch: NOT READY** — remaining work is fixture harden + live provider/infra/hardware acceptance, not greenfield feature builds for most of the 29.

---

## STOP

ROADMAP-2 complete. Read-only. **Public launch: NOT READY.**
