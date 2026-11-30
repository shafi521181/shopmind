# 02 — Page Family Mapping (18 Templates)

Maps Stitch exports → approved ShopMind AI page families. Filenames do not always match architecture numbers.

**Complexity scale:** L = Low · M = Medium · H = High · VH = Very High

---

## 01. Homepage

| Field | Detail |
|-------|--------|
| **Primary export** | `01.Homepage.html` (+ PNG) |
| **User goal** | Orient, discover categories/products, enter AI or shop paths quickly |
| **Main sections** | Promo/concierge bar; editorial hero slider; shop-by-category; flash sales; featured products; AI recommended; brands; AI smart shopping; trust; journal+newsletter |
| **Secondary** | Promotional trio banners; trending/best sellers; new arrivals split; testimonials |
| **Navigation** | Utility bar (shipping, EN/বাংলা, BDT); header nav Shop/Categories/New Arrivals/Best Sellers/Deals/Brands; NL search; account/wishlist/bag |
| **CTAs** | Shop The Collection; Explore Categories; Explore with Stylist AI; Add to Bag; brand/category explores |
| **Forms** | Search input; newsletter email |
| **Interactive** | Hero slider controls; wishlist/bag counters; AI entry |
| **Reusable** | AnnouncementBar, SiteHeader, SearchBar, ProductCard, EditorialHero, AIEntryPoint, SiteFooter |
| **Responsive** | `web_standard`, max-w 1440; mobile collapses nav |
| **Inconsistencies** | Heavy “Atelier” copy; hero overlays/badges; Stitch fonts ≠ approved |
| **Missing states** | Empty recommendations; search no-results; locale/currency change confirmation |
| **Complexity** | **H** |

---

## 02. Shop / All Products

| Field | Detail |
|-------|--------|
| **Primary export** | `Catalogy.html` |
| **Conflict variant** | `flagship_brand_storefront_catalog.html` (brand-storefront hybrid) |
| **User goal** | Browse full catalog with filters; find products without AI |
| **Main sections** | Header; filters/facets; product grid; AI curation prompt |
| **Secondary** | Discipline/category chips; sorting |
| **Navigation** | Standard storefront nav + breadcrumbs (variant-dependent) |
| **CTAs** | Add to Bag; Ask ShopMind AI; View all disciplines |
| **Forms** | Filter inputs/checkboxes; search |
| **Interactive** | Filters, sort, add-to-bag, AI ask |
| **Reusable** | ProductCard, filter bar, pagination/load controls, AIEntryPoint |
| **Responsive** | Filter drawer needed on mobile (pattern implied, not fully verified as separate mobile export) |
| **Inconsistencies** | Two catalog paradigms; “Catalogy” naming |
| **Missing states** | Empty catalog; zero filter results; loading skeletons |
| **Complexity** | **H** |

---

## 03. Category / Brand Listing

| Field | Detail |
|-------|--------|
| **Exports** | `Category  Details Page.html`; `Brand.html`; flagship catalog overlaps |
| **User goal** | Explore a category or brand; narrow to product |
| **Main sections** | Breadcrumb/hero; filters; product grid; brand A–Z (Brand); spotlight ateliers (Brand) |
| **Secondary** | Editorial cross-stories; AI brand advisor; trust strip |
| **Navigation** | Storefront nav + breadcrumbs |
| **CTAs** | Add to Bag; AI advisor; brand/category explores |
| **Forms** | A–Z/filter toolbar; facet controls |
| **Interactive** | Directory filters, AI panel entry |
| **Reusable** | Breadcrumb, ProductCard, BrandTile, Editorial cards |
| **Responsive** | Desktop-first; mobile filter UX unverified as dedicated export |
| **Inconsistencies** | Brand page highly editorial vs category PLP utilitarian |
| **Missing states** | Brand with no products; category SEO empty |
| **Complexity** | **H** |

---

## 04. Product Details

| Field | Detail |
|-------|--------|
| **Exports** | `04. Product Details.html` (**A**); `04Product Details-2.html` (**B**) |
| **User goal** | Evaluate product; choose variant/qty; add to bag; optionally ask AI |
| **Main sections (shared themes)** | Gallery; title/price; purchase actions; specs/trust; recommendations; AI concierge cues |
| **Variant A specifics** | Nav uses Collections + “AI Discover”; “Atelier Selection” path language |
| **Variant B specifics** | Nav aligned to homepage (Best Sellers/Deals); Quantity control; “Acoustic Agent” AI blocks |
| **CTAs** | Add to Bag; Ask ShopMind AI; COD/warranty trust |
| **Forms** | Variant/qty selectors (stronger in B) |
| **Interactive** | Gallery, wishlist, compare entry, AI |
| **Reusable** | ProductGallery, ProductPrice, VariantSelector, QuantitySelector, StockIndicator, AIExplanation |
| **Missing states** | OOS; backorder; invalid variant; image fail |
| **Complexity** | **VH** (plus variant decision) |

---

## 05. Shopping Cart

| Field | Detail |
|-------|--------|
| **Export** | `05. Shopping Cart.html` |
| **User goal** | Review bag; adjust qty; proceed to checkout |
| **Main sections** | Cart lines; order summary; offers; AI assist |
| **Secondary** | Continue shopping; delivery tracking teaser |
| **CTAs** | Continue Curating; Checkout path; Ask Lumière AI; Track Deliveries |
| **Forms** | Qty controls; promo (if present) |
| **Interactive** | Remove/update qty; AI ask |
| **Reusable** | CartItem, OrderSummary, QuantitySelector |
| **Missing states** | Empty cart; expired promo; stock changed |
| **Complexity** | **M** |

---

## 06. Checkout

| Field | Detail |
|-------|--------|
| **Export** | `06.Checkout.html` |
| **User goal** | Complete purchase (guest or signed-in) with minimal friction |
| **Main sections** | Guest continue / sign-in; address & contact; delivery; payment (incl. COD cues); summary |
| **Navigation** | Reduced chrome vs full storefront |
| **CTAs** | Continue as Guest; Sign In to Lumière Club; place order |
| **Forms** | Heavy form field set (~20 formish controls counted) |
| **Interactive** | Method selectors; validation (static mock) |
| **Reusable** | CheckoutForm, DeliveryMethodSelector, OrderSummary |
| **Missing states** | Payment failure; address validation errors; COD vs prepaid clarity |
| **Complexity** | **VH** |

---

## 07. Order Success & Tracking

| Field | Detail |
|-------|--------|
| **Exports** | `order_confirmation.html`; `Order tracking.html` |
| **User goal** | Confirm order; track fulfillment without account friction |
| **Main sections** | Confirmation message; order meta; next actions; tracking timeline/lookup |
| **CTAs** | Continue shopping; track; support |
| **Forms** | Tracking lookup inputs |
| **Reusable** | OrderStatus, OrderSummary snippet |
| **Inconsistencies** | Be Vietnam Pro only on these two; dual brand titles |
| **Missing states** | Invalid tracking token; delayed shipment; COD collection pending ≠ paid |
| **Complexity** | **M** |

---

## 08. AI Shopping Assistant

| Field | Detail |
|-------|--------|
| **Exports** | Desktop `09.AI Shopping Assistant.html`; Mobile duplicate pair; Floating `contextual_floating_ai_...` |
| **User goal** | Describe need in NL; get shortlist; act (PDP/compare/cart) |
| **Main sections** | Chat thread; constraints (budget/location); recommendation cards; actions |
| **CTAs** | Add to Bag; open PDP; compare |
| **Forms** | Chat composer |
| **Reusable** | AIChatPanel, AIRecommendationCard, FloatingAIAssistant, NaturalLanguageSearch |
| **Responsive** | Explicit mobile_tab + desktop studio |
| **Missing states** | AI uncertainty / “not verified fact”; no matches; tool failure |
| **Complexity** | **VH** |

---

## 09. AI Search Results

| Field | Detail |
|-------|--------|
| **Export** | `09. AI Search Results.html` |
| **User goal** | Review AI-interpreted search results; refine; open products |
| **Main sections** | Query interpretation; filters; result grid; AI rationale |
| **Forms** | Dense filter controls (~26 formish) |
| **Missing states** | Ambiguous query; zero results; hallucination disclaimer UI |
| **Complexity** | **H** |

---

## 10. Product Comparison

| Field | Detail |
|-------|--------|
| **Export** | `10.Product Comparison.html` |
| **User goal** | Compare shortlisted products; choose one; add to bag |
| **Main sections** | Comparison table/cards; AI summary; contenders |
| **CTAs** | View PDP; explore contenders |
| **Reusable** | AIComparisonSummary, ProductCard/compare columns |
| **Missing states** | Compare limit; attribute missing; remove column |
| **Complexity** | **H** |

---

## 11. Login / Register / Password Recovery

| Field | Detail |
|-------|--------|
| **Exports** | `11. Login.html`; `11 Register.html` |
| **User goal** | Authenticate or create account; recover access |
| **Main sections** | Auth form; trust/SSL claims; return to storefront |
| **Forms** | Email/password (+ register fields) |
| **CTAs** | Sign in/register; forgot password link |
| **Gap** | **No dedicated password-recovery HTML** |
| **Inconsistencies** | LUMIÈRE / VIP Concierge dominant |
| **Missing states** | Invalid credentials; lockout; reset sent/expired |
| **Complexity** | **M** (recovery design gap → P1) |

---

## 12. My Account / Orders / Profile / Addresses

| Field | Detail |
|-------|--------|
| **Export** | `12. My Accounts.html` |
| **User goal** | Manage identity, orders, wishlist, addresses |
| **Main sections** | Sidebar: Overview, Orders, Wishlist, Addresses; overview widgets |
| **CTAs** | Track; sign out; view orders |
| **Gap** | Dedicated order-detail / address-edit screens not separate exports |
| **Reusable** | AccountSidebar, OrderStatus, AddressForm (partial) |
| **Complexity** | **H** |

---

## 13. Wishlist & Saved Items

| Field | Detail |
|-------|--------|
| **Export** | `14. Wishlist & Saved Items.html` (misnumbered) |
| **User goal** | Save items; move to bag; compare |
| **Main sections** | Saved grid; filters/actions |
| **Missing states** | Empty wishlist; OOS saved item |
| **Complexity** | **M** |

---

## 14. Customer Support & Help Center

| Field | Detail |
|-------|--------|
| **Export** | `14. Customer Support & Help Center.html` |
| **User goal** | Self-serve help; contact channels; escalate |
| **Main sections** | Support search hero; recent order assist; help categories; FAQ; omnichannel contact; reassurance |
| **Forms** | Support search |
| **Missing states** | Ticket submitted; agent unavailable; auth-required order help |
| **Complexity** | **M** |

---

## 15. Corporate / Bulk Orders

| Field | Detail |
|-------|--------|
| **Export** | **None dedicated** |
| **Proxies** | Contact form supports corporate procurement wording; Support/Bulk mentions |
| **User goal** | Submit RFQ / bulk inquiry |
| **Gap** | Must design from Contact patterns or new Stitch |
| **Complexity** | **M** (after design decision) |

---

## 16. Deals & Offers

| Field | Detail |
|-------|--------|
| **Export** | `Deals & Offers.html` |
| **User goal** | Find promotions; act before expiry |
| **Main sections** | Deal heroes; offer grids; timers/labels (as designed) |
| **Missing states** | Expired deal; geo-ineligible offer |
| **Complexity** | **M** |

---

## 17. Journal / Blog / Buying Guides

| Field | Detail |
|-------|--------|
| **Exports** | `17 Blog.html`; `Blog Details.html` |
| **User goal** | Learn / decide; jump to shop or AI |
| **Main sections** | Editorial masthead; cover story; selections; guides; AI content advisor; newsletter |
| **Reusable** | EditorialHero, ArticleCard, FAQ-like decoders |
| **Complexity** | **H** |

---

## 18. About / Contact / FAQ / Policies

| Field | Detail |
|-------|--------|
| **Exports** | `18.About.html`; `18.Contact .html`; `returns_refunds_policy.html` |
| **User goal** | Trust, contact, legal/policy clarity |
| **Gaps** | FAQ standalone; Privacy; Terms — **not designed** |
| **Contact forms** | Department, name, email, mobile, channel, subject, message, attachments, consent |
| **Complexity** | **M** (+ content/legal gaps) |

---

## Cross-cutting non-route surfaces

| Surface | Export | Maps to |
|---------|--------|---------|
| Floating AI | `contextual_floating_ai_shopping_concierge_assistant.html` | Global AI widget |
| Mobile AI | Duplicate mobile pair | Responsive of template 08 |

## Coverage scorecard

| Status | Templates |
|--------|-----------|
| Strong design coverage | 01–10, 13, 14, 16, 17 (partial), 18 (partial) |
| Partial | 11 (no recovery UI), 12 (nested depth), 17/18 policies |
| Missing dedicated export | **15 Corporate/Bulk**; FAQ/Privacy/Terms pages |
