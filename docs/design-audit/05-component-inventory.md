# 05 — Component Inventory

Maps reusable UI components → Stitch exports that supply the pattern.  
**Status:** Design-derived; not implemented in code.

Legend: ● strong reference · ◐ partial · ○ conceptual only

---

## Global

| Component | Purpose | Source exports | Strength |
|-----------|---------|----------------|----------|
| **AnnouncementBar** | Utility promo, locale, currency | Homepage, Catalogy, Category, most commerce pages | ● |
| **SiteHeader** | Logo, nav, search, account, wishlist, bag | Homepage + PLP/PDP/Cart/Deals/etc. | ● |
| **MobileNavigation** | Compact nav / tab bar | AI mobile (`mobile_tab`); commerce mobile nav **not separately exported** | ◐ |
| **SearchBar** | NL + visual search field | Homepage header; AI Search Results | ● |
| **AIEntryPoint** | Chip/button/link into AI | Homepage (“Stylist AI”), Catalogy, PDP, floating widget | ● |
| **SiteFooter** | Links, trust, legal | Most `web_standard` pages | ● |
| **Breadcrumb** | Hierarchy path | Category, Brand, PDP, Deals, flagship catalog | ● |
| **LocaleCurrencySwitcher** | EN/বাংলা, BDT | Utility bars | ● |

---

## Commerce

| Component | Source exports | Strength |
|-----------|----------------|----------|
| **ProductCard** | Homepage, Catalogy, Category, Brand, Deals, Wishlist, AI results/recs | ● |
| **ProductGallery** | PDP A/B | ● |
| **ProductPrice** | PDP, cards, cart, compare (৳ formatting) | ● |
| **VariantSelector** | PDP (clearer in B) | ◐ |
| **StockIndicator** | PDP COD/availability copy — **claims unverified** | ◐ |
| **QuantitySelector** | PDP B, Cart | ● |
| **CartItem** | Shopping Cart | ● |
| **OrderSummary** | Cart, Checkout, Confirmation | ● |
| **CheckoutForm** | Checkout | ● |
| **DeliveryMethodSelector** | Checkout | ● |
| **PromoBanner / DealCard** | Homepage flash, Deals & Offers | ● |
| **FilterPanel** | Catalogy, Category, AI Search, Wishlist | ● |
| **BrandTile / BrandDirectory** | Brand.html, homepage brands | ● |
| **CategoryBentoCard** | Homepage categories | ● |
| **CompareTable / CompareColumn** | Product Comparison | ● |
| **PaymentMethodSelector** | Checkout (COD cues) | ◐ |

---

## AI

| Component | Source exports | Strength |
|-----------|----------------|----------|
| **FloatingAIAssistant** | `contextual_floating_ai_shopping_concierge_assistant.html` | ● |
| **AIChatPanel** | AI Shopping Assistant desktop + mobile | ● |
| **AIRecommendationCard** | AI assistant, homepage AI recs, floating | ● |
| **AIComparisonSummary** | Product Comparison (+ AI assistant flows) | ● |
| **NaturalLanguageSearch** | Header search; AI Search Results query interpretation | ● |
| **AIExplanation** | PDP AI blocks; AI Search rationale; assistant synthesis | ● |
| **AIConstraintBar** | Mobile AI budget/location strip | ● |

---

## Account

| Component | Source exports | Strength |
|-----------|----------------|----------|
| **AccountSidebar** | My Accounts | ● |
| **AddressForm** | Checkout (+ Account — detail editor not dedicated) | ◐ |
| **OrderStatus** | My Accounts, Order tracking, Confirmation, Support recent-order | ● |
| **WishlistCard** | Wishlist & Saved Items | ● |
| **AuthForm** | Login, Register | ● |
| **PasswordRecoveryForm** | — | ○ **missing export** |

---

## Content / Support

| Component | Source exports | Strength |
|-----------|----------------|----------|
| **EditorialHero** | Homepage, Blog, About, Brand | ● |
| **ArticleCard** | Blog listing, homepage journal | ● |
| **ArticleBody** | Blog Details | ● |
| **FAQAccordion** | Support FAQ matrix; Contact/About fragments | ● |
| **HelpCategoryGrid** | Support | ● |
| **ContactChannelList** | Support, Contact | ● |
| **NewsletterSignup** | Homepage, Blog | ● |
| **PolicyContentLayout** | returns_refunds_policy | ● |
| **CorporateInquiryForm** | Contact (procurement-oriented fields) | ◐ |
| **TestimonialCard** | Homepage | ● |
| **TrustStrip** | Homepage, Brand, Support reassurance | ● |

---

## Suggested storefront module grouping

```text
components/
  layout/       AnnouncementBar SiteHeader MobileNavigation SiteFooter Breadcrumb
  commerce/     Product* Cart* Checkout* Filter* Brand* Deal*
  ai/           FloatingAIAssistant AIChatPanel AIRecommendationCard ...
  account/      AccountSidebar AuthForm OrderStatus WishlistCard AddressForm
  content/      EditorialHero ArticleCard FAQAccordion NewsletterSignup ...
  ui/           Button Input Select Badge Icon QuantitySelector ...
```

---

## Priority build order (components)

1. Design-system `ui/*` (Button, Input, Badge, Icon)  
2. Layout shell (Header/Footer/Announcement/Search)  
3. ProductCard + ProductPrice  
4. CartItem + OrderSummary + QuantitySelector  
5. PDP gallery/variants  
6. AI entry + FloatingAIAssistant + AIRecommendationCard  
7. Account/Auth  
8. Editorial/Support  

---

## Gaps

- No dedicated **Admin** components in Design.  
- No verified **empty/error/skeleton** component set in exports.  
- Mobile commerce nav pattern incomplete vs mobile AI.  
- Password recovery & corporate page compositions need synthesis from Auth/Contact.
