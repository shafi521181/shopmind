# 03 — Simplification Audit

**Rule:** Decisions affect implementation blueprints only. `/Design` source sections are **not** deleted or edited.

**Classification:** KEEP · MERGE · MOVE · COLLAPSE · REMOVE

---

## Homepage (`01.Homepage.html`)

| Section | Decision | Rationale |
|---------|----------|-----------|
| Promo / concierge utility bar | **KEEP** | Locale, currency, delivery promise — high task utility |
| Editorial hero slider | **KEEP** (cap to 1–3 slides) | Brand + primary CTA; multi-slide OK if not auto-noise |
| Shop by category | **KEEP** | Core discovery path |
| Flash sales | **KEEP** | Conversion lever; time-bound offers |
| Featured products | **KEEP** | Primary merchandising |
| Promotional asymmetrical trio | **MERGE** into Featured or Deals teaser | Reduces scroll before first product action |
| Trending + Best Sellers | **MERGE** with Featured into one “Picks” module with tabs | Cuts duplicate grids |
| New Arrivals split editorial | **KEEP** (single module) | Distinct merchandising intent |
| AI Recommended for You | **KEEP** | AI-first differentiator |
| Shop by brand | **KEEP** (compact strip) | Brand discovery without full directory |
| Signature AI smart shopping experience | **MERGE** into AI Recommended + header AI entry | Avoid third AI pitch block |
| Why shop with us | **COLLAPSE** into compact trust row | Reassurance without long scroll |
| Testimonials | **COLLAPSE** or MOVE to About | Social proof; not required for first purchase path |
| Journal + newsletter | **KEEP** newsletter; **MOVE** journal teasers emphasis lower | Capture demand without displacing shop CTAs |

**Impact:** Fewer competing product grids → faster path to PDP/cart. Trust/AI still accessible. Conversion: clearer primary CTA hierarchy.

---

## Shop / Catalog

| Section | Decision | Source |
|---------|----------|--------|
| Faceted filters + product grid | **KEEP** | `Catalogy.html` |
| AI curation prompt | **KEEP** | Non-blocking assist |
| Flagship brand-storefront hybrid | **REMOVE** as alternate Shop IA; **MOVE** unique brand hero patterns into Brand template | `flagship_brand_storefront_catalog.html` |
| Duplicate “atelier” marketing chrome | **MERGE** with standard header | Consistency |

**Impact:** One Shop mental model. Brand pages remain rich. Shopping speed ↑.

---

## Category / Brand

| Section | Decision |
|---------|----------|
| Category hero + filters + grid | **KEEP** |
| Brand A–Z directory + spotlight | **KEEP** |
| Cross-brand editorial stories on Brand | **COLLAPSE** below fold / “Stories” tab |
| AI brand advisor | **KEEP** (side panel or inline, not second page) |
| Trust strip | **MERGE** with global footer trust |

---

## Product Details

| Section | Decision |
|---------|----------|
| Gallery, price, variants, ATC | **KEEP** — canonical from **Variant B** (qty + clearer purchase) |
| Nav system | **KEEP** homepage-aligned nav from **B** |
| AI Discover / Acoustic Agent blocks | **MERGE** into one `AIExplanation` + entry to assistant |
| Deep specs | **COLLAPSE** accordion / tabs |
| Warranty/COD claims | **KEEP** only if CMS/API-backed; flag unverified copy (see brand audit) |
| Variant A unique nav (“Collections”, “AI Discover”) | **REMOVE** from IA (retain ideas in components if useful) |

**Impact:** One PDP. Faster ATC. AI assist remains. Essential specs accessible via progressive disclosure.

---

## Cart & Checkout

| Section | Decision |
|---------|----------|
| Line items + summary | **KEEP** |
| “Continue Curating” label | **MERGE** wording → “Continue shopping” (clearer) |
| Ask AI from cart | **KEEP** |
| Checkout guest path | **KEEP** |
| “Sign In to Lumière Club” | **REMOVE** club framing → “Sign in for faster checkout” |
| Redundant trust/SSL stacks | **MERGE** into one compact trust row |

**Impact:** Less brand confusion; guest checkout speed preserved; conversion ↑ via clarity.

---

## Order confirmation / tracking

| Section | Decision |
|---------|----------|
| Confirmation summary + next steps | **KEEP** |
| Tracking timeline / lookup | **KEEP** |
| Dual ShopMind + Lumière titles | **REMOVE** Lumière entity naming |
| Extra font (Be Vietnam) | **REMOVE** at implementation (use system tokens) |

---

## AI surfaces

| Section | Decision |
|---------|----------|
| Full AI studio page | **KEEP** as `/ai` |
| Mobile AI concierge | **KEEP** as responsive of same product (drop duplicate file in impl) |
| Floating concierge | **KEEP** global; suppress on checkout payment step if distracting |
| Telemetry / fatigue-index style claims | **COLLAPSE**/REMOVE unless scientifically backed — show only API-verified attributes |
| Recommendation cards → ATC/Compare | **KEEP** |

**Impact:** AI assists without inventing facts. Classic paths remain.

---

## Auth & Account

| Section | Decision |
|---------|----------|
| Login / Register forms | **KEEP** |
| LUMIÈRE VIP Concierge desk framing | **REMOVE** as primary brand; optional support phone as ShopMind Support |
| Account sidebar sections | **KEEP** |
| Deep order/address editors | **MOVE** to nested routes (design from Account patterns) |
| Password recovery | **KEEP** as required journey — **design gap** (implement minimal UI even without Stitch) |

---

## Wishlist / Support / Deals / Journal

| Section | Decision |
|---------|----------|
| Wishlist grid + move to bag | **KEEP** |
| Support search + categories + FAQ + channels | **KEEP**; FAQ **MOVE** deep links to `/help/faq` later |
| “Patron” wording | **MERGE** → Customer / You |
| Deals grids | **KEEP**; merge overlapping homepage flash if duplicated |
| Blog cinematic modules | **KEEP** hero + guides; **COLLAPSE** excess cinematic breaks |
| Newsletter | **KEEP** |

---

## About / Contact / Policies / Corporate

| Section | Decision |
|---------|----------|
| About story | **KEEP** condensed |
| Contact form (incl. corporate fields) | **KEEP**; Corporate **MOVE** dedicated route `/corporate` reusing form schema |
| Returns policy page | **KEEP** |
| Privacy/Terms | **KEEP** as required pages — content TBD (missing designs) |
| Marketing consent copy mixing Lumière Bengal | **REMOVE** dual-entity legal voice |

---

## Global simplification principles

1. **One brand voice:** ShopMind AI.  
2. **One header IA** across commerce pages.  
3. **One PDP**, one Shop listing paradigm.  
4. **AI is additive** — never the only path.  
5. **Progressive disclosure** for specs, policies, editorial depth.  
6. **No unverified live claims** (stock, warranty, delivery, security) in UI copy without backend truth.

### Shopping-speed / conversion summary

| Change theme | Speed | Conversion | Info still accessible? |
|--------------|-------|------------|------------------------|
| Merge duplicate homepage grids | ↑ | ↑ (clearer CTA) | Yes via tabs/filters |
| Canonical PDP B | ↑ | ↑ | Specs in accordion |
| Drop Lumière Club friction wording | ↑ | ↑ | Account benefits elsewhere |
| Collapse testimonials/trust essays | ↑ | Neutral/↑ | About / trust row |
| Keep guest checkout + AI ATC | ↑ | ↑ | Yes |
