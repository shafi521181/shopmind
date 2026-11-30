# 08 — Brand & Content Consistency Audit

**Important:** Screenshot/HTML marketing copy is **not** legally or commercially verified. Treat all delivery, warranty, security, payment, and certification claims as **untrusted** until business/legal confirms.

Term frequencies counted across 28 HTML files (approx.):

| Term | Hits | Files |
|------|-----:|------:|
| ShopMind | 151 | 28 |
| ShopMind AI | 91 | 28 |
| Atelier | 269 | 27 |
| Concierge | 130 | 28 |
| Lumière | 75 | 24 |
| VIP | 76 | 22 |
| Bengal | 57 | 19 |
| Patron | 49 | 14 |
| Lumière Atelier | 13 | 6 |
| LUMIERE / LUMIÈRE | 15 | ~6–5 |
| warranty | 17 | 11 |
| SSL | 6 | 5 |
| COD | 9 | 5 |
| same-day | 3 | 3 |
| 14-day | 6 | 6 |
| ৳ | 442 | 26 |

---

## 1. Brand identity conflicts

| Identity | Where strongest | Conflict |
|----------|-----------------|----------|
| **ShopMind AI** (product platform) | Headers, AI surfaces, most titles | Canonical per master brief |
| **Lumière / Lumière Atelier / LUMIÈRE** | Login, Checkout, Confirmation, Tracking, Returns, Cart AI CTA, Account | Reads as separate luxury house / club |
| **Lumière Bengal / Bengal Atelier** | Account, Contact consent, login desk | Geo sub-brand without config |
| **Atelier / Concierge / Patron** | Nearly ubiquitous editorial voice | Soft brand vs customer-friendly UX |

**Master instruction:** Do **not** introduce Lumière Atelier as a separate business/legal entity unless configuration says so.  
**Audit finding:** Exports currently **do** present it that way on money and auth paths — **P0 content decision**.

### Recommended content policy (pending approval)

| Use | Guidance |
|-----|----------|
| Product name | ShopMind AI |
| Editorial metaphor | “atelier”, “concierge” lowercase OK sparingly |
| Legal entity / club | Remove Lumière Club / LUMIÈRE wordmarks |
| Customer noun | Customer / You — not Patron |
| Support | ShopMind Support — not VIP Concierge Desk unless real SKU |

---

## 2. Navigation & labeling inconsistencies

| Pattern A | Pattern B | Pages |
|-----------|-----------|-------|
| Shop · Categories · New Arrivals · Best Sellers · Deals · Brands | Storefront · Collections · Catalog · AI Shopping Studio | AI desktop nav |
| Best Sellers / Deals | Collections / AI Discover | PDP A vs B |
| Journal | Blog | Mixed |
| Bag vs Shopping Bag vs Cart | Mixed |

**P1:** Canonical IA labels required before Phase 02 shell.

---

## 3. Claims audit (unverified)

| Claim type | Examples in exports | Risk |
|------------|---------------------|------|
| Delivery | Complimentary express over ৳3,500; Dhaka same-day within 2 hrs; Smart Delivery Guarantee | Operationally binding if shown |
| Returns | Easy 14-day returns | Policy must match `returns_refunds_policy` + legal |
| Payment | COD mentions; SSL 256-Bit Encrypted | Security claims need accuracy |
| Warranty | Official Bangladesh warranty language on AI/PDP | Must be product-data driven |
| AI capability | “Synthesized 29 Models”; acoustic fatigue index; anticipatory intelligence | Must not invent facts |
| Membership | Lumière Club / VIP | No backend concept defined |
| Phone | `+880 9612 000 888` on login | Unverified number |

**Rule for implementation:** AI output and marketing modules must label recommendations as assistance; stock/price/warranty/delivery only from APIs.

---

## 4. Support & legal copy

| Topic | Status |
|-------|--------|
| Returns & Refunds page | Designed |
| Privacy / Terms | Linked widely; **pages not designed**; copy unknown |
| Contact consent | Mixes ShopMind AI storage + Lumière Bengal marketing guarantee |
| FAQ | Embedded in Support — OK for v1 |
| Corporate procurement | Example subject lines in Contact — good, needs clear brand |

---

## 5. Commerce content consistency

| Topic | Finding |
|-------|---------|
| Currency | BDT / ৳ dominant — good for BD market |
| Language toggle | EN / বাংলা shown; Bangla content samples limited |
| Pricing | Displayed in UI mocks — not live |
| COD | Present on PDP/cart/checkout — define status model carefully |

---

## 6. Priority content actions

| ID | Action | Priority |
|----|--------|----------|
| B1 | Choose canonical brand: ShopMind AI only vs configured house brand | P0 |
| B2 | Rewrite auth/checkout/confirmation strings away from LUMIÈRE entity | P0 |
| B3 | Replace Patron → Customer in UI | P1 |
| B4 | Canonical primary nav labels | P1 |
| B5 | Legal review of delivery/return/SSL/warranty claims | P0 before launch |
| B6 | AI disclaimer component for recommendations | P0 |
| B7 | Verify support phone/email | P1 |
| B8 | Draft Privacy & Terms (missing designs) | P1 |
