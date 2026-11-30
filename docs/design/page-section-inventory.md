# Page → Section Inventory — Checkpoint A

**Date:** 2026-11-17  
**Purpose:** Every Design page’s visible sections, editable content, interactions, and backend authority.

**Legend**

| Tag | Meaning |
|-----|---------|
| `CMS` | Editorial presentation — must become CMS-managed |
| `DOMAIN` | Authoritative commerce/security service — not CMS JSON |
| `HYBRID` | CMS labels/layout + domain data |
| `STATIC-OK` | May stay code-owned chrome (header/footer shell) with global CMS config later |

---

## `/` Homepage — `01.Homepage.html`

| Section | Type | Editable | Data source | Authority |
|---------|------|----------|-------------|-----------|
| Announcement / utility bar | Global | Copy, links, locale cues | Global settings | CMS |
| Header + NL search | Global | Nav items, labels | Navigation + search config | CMS + DOMAIN search |
| Hero slider | Hero | Slides, media, CTAs, autoplay | CMS sections | CMS |
| Shop-by-category | Category grid | Title, selected categories | Catalog categories | HYBRID |
| Flash / deals rail | Product/deal | Title, campaign binding | Promotions + catalog | HYBRID |
| Featured / new / best sellers | Product rail | Title, source, count | Catalog queries | HYBRID |
| AI recommendations | AI showcase | Title, CTA | AI + catalog IDs | HYBRID |
| Brand strip | Brand grid | Title, brands | Brands API | HYBRID |
| Trust highlights | Feature grid | Icons, copy | CMS | CMS |
| Journal + newsletter | Blog + form | Titles, articles, form | Articles + newsletter | HYBRID |
| Footer | Global | Columns, links | Navigation/footer | CMS |

**Interactions:** slider, wishlist/add-to-bag, AI entry, newsletter submit.  
**Auth:** none required.  
**Missing states:** empty rails, AI failure, locale switch confirmation.

---

## `/shop` — `Catalogy.html`

| Section | Notes | Authority |
|---------|-------|-----------|
| Breadcrumb / intro | CMS | CMS |
| Facets + sort | DOMAIN catalog filters | DOMAIN |
| Product grid | Catalog search | DOMAIN |
| AI curation prompt | CMS CTA → `/ai` or `/search` | HYBRID |

---

## `/categories/[slug]` — `Category  Details Page.html`

| Section | Authority |
|---------|-----------|
| Category hero / description | CMS (category landing) + Catalog |
| Filters / sort / grid | DOMAIN |
| Related categories / promos | CMS / HYBRID |

---

## `/brands` — `Brand.html`

| Section | Authority |
|---------|-----------|
| Editorial hero + collage | CMS |
| Sticky A–Z toolbar | CMS behavior + brand list DOMAIN |
| Spotlight ateliers | CMS curated brand IDs → Brands API |
| A–Z directory | DOMAIN brands |
| Cross-brand stories / bundles | CMS (prices must be DOMAIN if real SKUs) |
| AI brand advisor | HYBRID → AI |
| Trust strip | CMS |

---

## `/brands/[slug]` — `flagship_brand_storefront_catalog.html`

| Section | Authority |
|---------|-----------|
| Identity ribbon | CMS brand landing |
| Cinematic hero | CMS |
| Brand story + pillars | CMS |
| Division switcher | CMS → filter DOMAIN products |
| Best sellers / catalog PLP | DOMAIN (brand filter) |
| In-brand compare matrix | CMS presentation; specs from DOMAIN if available |
| Buying guides | Articles CMS |
| AI advisor | HYBRID |
| Assurance + related brands | CMS |

---

## `/products/[slug]` — PDP A/B

| Section | Authority |
|---------|-----------|
| Gallery, price, variants, stock, ATC | DOMAIN |
| Editorial blocks / FAQ / buying tips | CMS product editorial |
| Related products | DOMAIN |
| AI explanation / agent | HYBRID |

**CMS must not override price, stock, warranty facts, or payment.**

---

## `/cart` · `/checkout` · `/orders/*`

| Surface | CMS allowed | Forbidden |
|---------|-------------|-----------|
| Cart | Help copy, empty-state art, trust labels | Line totals, inventory, promo math |
| Checkout | Labels, help text, layout chrome | Payment authorization, pricing, order create |
| Confirmation / tracking | Messaging templates | Order state mutation |

---

## `/search` · `/ai` · floating concierge

| Section | Authority |
|---------|-----------|
| Landing copy / empty states | CMS |
| Query interpretation / results | DOMAIN AI + Catalog |
| Constraint chips | CMS defaults + runtime AI | HYBRID |

---

## `/compare` · `/wishlist`

| Section | Authority |
|---------|-----------|
| Shell / empty / CTAs | CMS |
| Product rows | DOMAIN (wishlist/compare services) |

---

## `/login` · `/register` · `/account/*`

| Section | Authority |
|---------|-----------|
| Marketing panels / copy | CMS (optional) |
| Auth forms, session, PII | DOMAIN Auth |
| Orders, addresses, security | DOMAIN Account |

---

## `/deals` · `/deals/[slug]`

| Section | Authority |
|---------|-----------|
| Editorial heroes, banners | CMS |
| Deal products / timers | DOMAIN Promotions (no fabricated deadlines) |

---

## `/journal` · `/journal/[slug]`

| Section | Authority |
|---------|-----------|
| Listing grid / heroes | CMS articles |
| Article body / related | CMS |
| Related products | DOMAIN IDs only |

---

## `/about` · `/contact` · `/corporate`

| Section | Authority |
|---------|-----------|
| All editorial | CMS |
| Contact / RFQ forms | Form definitions CMS + submission DOMAIN |
| Map / channels | CMS |

---

## `/help` · `/help/faq` · `/returns` · `/policies/*`

| Section | Authority |
|---------|-----------|
| Help hero, categories, FAQ matrix | CMS |
| Recent orders rail | DOMAIN Orders (auth) |
| Concierge channels | CMS + contact config |
| Policy body | CMS pages/articles |

---

## Section type registry (proposed for Checkpoint B+)

Derived from Design + existing admin allowlist (`hero`, `rich_text`, `product_rail`, `category_grid`, `banner`, `faq`, `cta`):

| ID | Category | Design sources | Data source capability |
|----|----------|----------------|------------------------|
| `announcement_bar` | Global | Most pages | None / settings |
| `hero_slider` | Hero | Homepage | Media |
| `editorial_hero` | Hero | Brand, About, Journal, Deals | Media |
| `category_grid` | Commerce | Homepage | Categories |
| `product_rail` | Commerce | Homepage, Brand, PDP | Products query |
| `product_grid` | Commerce | Shop, Category, Brand catalog | Products search |
| `brand_grid` | Commerce | Homepage, Brands | Brands |
| `brand_spotlight` | Commerce | Brands, Brand details | Brands |
| `promo_banner` | Growth | Homepage, Deals | Optional campaign ID |
| `flash_deals` | Growth | Homepage, Deals | Promotions |
| `ai_search_banner` | AI | Search, Homepage | — |
| `ai_recommendation` | AI | Homepage, AI | AI + product IDs |
| `ai_assistant_cta` | AI | Many | Link `/ai` |
| `image_text_split` | Editorial | About, Brand story | Media |
| `rich_text` | Editorial | Policies, About | — |
| `feature_grid` | Editorial | Trust, Help categories | — |
| `testimonials` | Editorial | Homepage | — |
| `faq_accordion` | Support | Help, Contact | — |
| `blog_grid` | Content | Journal, Homepage | Articles |
| `buying_guide_cards` | Content | Brand details | Articles |
| `video_feature` | Media | (sparse in Design) | Media |
| `newsletter` | Growth | Homepage, Journal | Form |
| `contact_form` | Support | Contact | Form |
| `corporate_rfq_form` | B2B | Contact/Corporate | Form |
| `custom_cta` | Growth | Widespread | Link |
| `countdown_campaign` | Growth | Deals | Promotion schedule DOMAIN |
| `comparison_matrix` | Commerce | Brand details, Compare | Manual / product IDs |
| `related_products` | Commerce | PDP, Blog | Products |
| `help_order_rail` | Support | Help Center | Orders DOMAIN |
| `trust_strip` | Editorial | Brand, Help, Homepage | — |
| `global_footer_cta` | Global | Footer | — |

Do not invent section types without a Design occurrence unless needed for global chrome.
