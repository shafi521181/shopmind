# 06 — User Journey Audit

Journeys inferred from Stitch HTML structure and CTAs. Interactive validation against a running app: **N/A** (no app yet). Findings are design-level.

---

## A. Homepage → Product → Cart → Checkout → Confirmation

**Happy path (intended):** Hero/Category/Featured → PDP → Add to Bag → Cart → Checkout → `order_confirmation`

| Issue | Severity | Notes |
|-------|----------|-------|
| Homepage scroll depth before products | P1 | 14 section bands; many grids compete |
| Dual PDP variants confuse ATC patterns | P0 | Qty clearer on B |
| “Continue Curating” label | P2 | Unclear vs Continue shopping |
| Lumière Club sign-in on checkout | P1 | Brand/friction confusion for guests |
| Success claims without payment truth | P0 (impl) | Design shows success; must not fake in build |
| Missing payment error / stock-changed mid-checkout | P0 | No error screens in exports |

**Unnecessary clicks:** Possible extra AI/editorial detours before Shop.  
**Duplicate entry:** Guest may re-enter contact if later registers (expected; offer account creation post-purchase).

---

## B. Search → Filter → Product → Checkout

**Path:** Header NL/visual search → AI Search Results or catalog → filters → PDP → checkout

| Issue | Severity | Notes |
|-------|----------|-------|
| Search may land on AI Results vs classic PLP — IA unclear | P1 | Need routing rule |
| AI Search filter density high (~26 formish controls) | P1 | Mobile overwhelm risk |
| Visual search camera control | P2 | No failure state designed |
| Zero-results / ambiguous query UI | P1 | Missing |

---

## C. AI Prompt → Recommendations → Compare → Add to Cart

**Path:** Assistant / floating / Stylist AI → rec cards → Comparison → ATC

| Issue | Severity | Notes |
|-------|----------|-------|
| Three AI surfaces without clear when-to-use | P1 | Define IA |
| Unverified “synthesized N models” / fatigue index copy | P0 (content) | Must not present as fact |
| Compare entry from AI not always explicit | P2 | Ensure CTA on rec cards |
| Dead end if user closes floating AI | P2 | Persist session |

---

## D. Category → Product → Wishlist → Cart

**Path:** Categories nav → Category page → PDP → Wishlist → Cart

| Issue | Severity | Notes |
|-------|----------|-------|
| Wishlist numbered as “14” in design pack only | P3 | Impl naming |
| OOS wishlist item state missing | P1 | |
| Move-all-to-cart / select actions density | P2 | Wishlist has many buttons |

---

## E. Guest Checkout → Order Tracking

**Path:** Checkout “Continue as Guest” → Confirmation → Order tracking lookup

| Issue | Severity | Notes |
|-------|----------|-------|
| Guest path present — **KEEP** | — | Aligns with AI-first UX principles |
| Tracking page dual-brand title | P1 | |
| Invalid order/token error UI missing | P1 | |
| COD: delivery ≠ payment collected | P0 (domain) | Must reflect in status model/UI |

---

## F. Login → Account → Order History

**Path:** Sign In → My Accounts → Orders / Track

| Issue | Severity | Notes |
|-------|----------|-------|
| Password recovery screen missing | P1 | Forgot link only |
| Order detail depth limited in single dashboard export | P1 | Nested routes needed |
| “Lumière Bengal” in account chrome | P1 | Brand conflict |
| Auth error states missing | P1 | |

---

## G. Support → Order Help → Human Escalation

**Path:** Help Center → recent order assist → FAQ → omnichannel contact

| Issue | Severity | Notes |
|-------|----------|-------|
| Recent order assist assumes authenticated “patron” | P1 | Guest order-help path unclear |
| Escalation success/queue feedback missing | P2 | |
| Ticket/attachment flow only strong on Contact | P2 | Connect Support → Contact |

---

## H. Corporate Inquiry → RFQ Submission

**Path:** Contact form (corporate example copy) / Support bulk mentions → submit

| Issue | Severity | Notes |
|-------|----------|-------|
| No dedicated Corporate page | P1 | Journey lacks clear entry in primary nav |
| RFQ fields exist on Contact — good seed | — | Promote to `/corporate` |
| Submission success/error states missing | P1 | |
| “Lumière Bengal Atelier” in consent copy | P1 | Legal voice conflict |

---

## Cross-journey systemic issues

| Theme | Examples | Priority |
|-------|----------|----------|
| Excessive scrolling | Homepage, Blog cinematic stack | P1 |
| Confusing labels | Continue Curating, Patron, Lumière Club, Atelier PDP | P1 |
| Unclear navigation | Collections vs Best Sellers across PDP A/B; AI Studio nav set | P1 |
| Dead ends | Footer Privacy/Terms without pages; Forgot password | P0–P1 |
| Missing feedback | Forms mostly static success; few error designs | P0 |
| Duplicate data entry | Address in checkout vs account (mitigate via sign-in) | P2 |
| Brand dual-identity | ShopMind vs Lumière across money paths | P0 |

---

## Journey optimization targets (blueprint)

1. Homepage → first product interaction within 1–2 scrolls.  
2. Guest checkout ≤ one page (sections, not multi-step wizard) unless payment requires.  
3. AI rec card always exposes: PDP, Compare, Add to Bag.  
4. Every form: validation, error, success, pending states.  
5. Corporate link in footer + Contact department preset.
