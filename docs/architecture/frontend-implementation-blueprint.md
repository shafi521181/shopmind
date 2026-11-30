# Frontend Implementation Blueprint

**Phase:** 00 (blueprint only — no scaffolding in this phase)  
**Stack target:** Next.js App Router · React · TypeScript · Tailwind · accessible components  
**Design source:** `/Design` Stitch exports + approved tokens (after decision log)

---

## 1. Final route map (proposed)

| Route | Template | Primary design source |
|-------|----------|----------------------|
| `/` | 01 Homepage | `01.Homepage.html` |
| `/shop` | 02 Shop | `Catalogy.html` |
| `/categories/[slug]` | 03 Category | `Category  Details Page.html` |
| `/brands` | 03 Brand index | `Brand.html` |
| `/brands/[slug]` | 03 Brand PLP | Brand + flagship patterns |
| `/products/[slug]` | 04 PDP | **Canonical: `04Product Details-2.html`** (pending approval) |
| `/cart` | 05 Cart | `05. Shopping Cart.html` |
| `/checkout` | 06 Checkout | `06.Checkout.html` |
| `/orders/confirmation/[id]` | 07 Success | `order_confirmation.html` |
| `/orders/track` | 07 Tracking | `Order tracking.html` |
| `/orders/track/[token]` | 07 Tracking detail | same |
| `/ai` | 08 Assistant | `09.AI Shopping Assistant.html` (+ mobile behavior) |
| `/search` | 09 AI/classic search results | `09. AI Search Results.html` |
| `/compare` | 10 Compare | `10.Product Comparison.html` |
| `/login` | 11 | `11. Login.html` |
| `/register` | 11 | `11 Register.html` |
| `/password/forgot` | 11 | **Synthesize** (gap) |
| `/password/reset` | 11 | **Synthesize** (gap) |
| `/account` | 12 | `12. My Accounts.html` |
| `/account/orders` | 12 | Account sidebar |
| `/account/orders/[id]` | 12 | Synthesize |
| `/account/addresses` | 12 | Synthesize from checkout |
| `/account/profile` | 12 | Synthesize |
| `/wishlist` | 13 | `14. Wishlist & Saved Items.html` |
| `/help` | 14 | Support export |
| `/help/faq` | 14/18 | Support FAQ section |
| `/corporate` | 15 | Contact form schema (**gap page**) |
| `/deals` | 16 | `Deals & Offers.html` |
| `/journal` | 17 | `17 Blog.html` |
| `/journal/[slug]` | 17 | `Blog Details.html` |
| `/about` | 18 | `18.About.html` |
| `/contact` | 18 | `18.Contact .html` |
| `/policies/returns` | 18 | `returns_refunds_policy.html` |
| `/policies/privacy` | 18 | **Content gap** |
| `/policies/terms` | 18 | **Content gap** |

**Non-route:** `FloatingAIAssistant` on commerce layouts (suppress on sensitive checkout steps as needed).

---

## 2. Shared layout architecture

```text
RootLayout
├── providers (Query/Auth/Cart/AI session)
├── fonts (Manrope + DM Serif + Bangla fallback — pending)
└── children

(marketing)/layout
├── AnnouncementBar
├── SiteHeader (SearchBar, AIEntryPoint)
├── main
├── FloatingAIAssistant
└── SiteFooter

(checkout)/layout
└── reduced chrome (trust + logo + secure label)

(account)/layout
├── SiteHeader (compact)
└── AccountSidebar + main

(ai)/layout
└── AI chrome (desktop studio / mobile tab patterns)
```

---

## 3. Page → component map (high level)

| Page | Key components |
|------|----------------|
| Home | EditorialHero, CategoryBento, ProductCard grids, AIRecommendationCard, NewsletterSignup, TrustStrip |
| Shop/Category/Brand | Breadcrumb, FilterPanel, ProductCard, AIEntryPoint |
| PDP | ProductGallery, ProductPrice, VariantSelector, QuantitySelector, StockIndicator, AIExplanation |
| Cart | CartItem, OrderSummary, AIEntryPoint |
| Checkout | CheckoutForm, DeliveryMethodSelector, PaymentMethodSelector, OrderSummary |
| AI | AIChatPanel, AIConstraintBar, AIRecommendationCard |
| Search | NaturalLanguageSearch, FilterPanel, ProductCard, AIExplanation |
| Compare | CompareTable, AIComparisonSummary |
| Account | AccountSidebar, OrderStatus, WishlistCard, AddressForm |
| Support | HelpCategoryGrid, FAQAccordion, ContactChannelList |
| Journal | EditorialHero, ArticleCard, ArticleBody |

---

## 4. Proposed TypeScript interfaces (initial)

```ts
export type Money = { amount: number; currency: 'BDT' | string };

export type ProductCardDTO = {
  id: string;
  slug: string;
  title: string;
  brand?: { id: string; name: string; slug: string };
  thumbnailUrl: string;
  price: Money;
  compareAtPrice?: Money;
  badges?: string[];
  inStock: boolean;
};

export type ProductDetailDTO = ProductCardDTO & {
  images: { url: string; alt: string }[];
  description: string;
  attributes: Record<string, string>;
  variants: {
    id: string;
    sku: string;
    label: string;
    price: Money;
    inStock: boolean;
    stockCount?: number; // only if API allows
  }[];
  warranty?: string; // API-backed only
};

export type CartDTO = {
  id: string;
  currency: string;
  items: {
    id: string;
    variantId: string;
    product: ProductCardDTO;
    quantity: number;
    lineTotal: Money;
  }[];
  subtotal: Money;
  discounts: Money;
  shippingEstimate?: Money;
  grandTotal: Money;
};

export type CheckoutDraftDTO = {
  mode: 'guest' | 'authenticated';
  contact: { email: string; phone?: string };
  shippingAddress: AddressDTO;
  billingAddress?: AddressDTO;
  deliveryMethodId: string;
  paymentMethodId: string;
  notes?: string;
};

export type AddressDTO = {
  id?: string;
  name: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  zone?: string;
  postalCode?: string;
  country: string;
};

export type OrderDTO = {
  id: string;
  number: string;
  status: string;
  paymentStatus: string; // distinct from delivery
  fulfillmentStatus: string;
  totals: { grandTotal: Money };
  items: CartDTO['items'];
  trackingToken?: string;
};

export type AIChatMessage = {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  createdAt: string;
  recommendations?: ProductCardDTO[];
  explanations?: string[]; // never treated as verified facts
};

export type AISearchResultDTO = {
  query: string;
  interpretedIntent?: string;
  products: ProductCardDTO[];
  filtersApplied: Record<string, string[]>;
};
```

---

## 5. Frontend state boundaries

| State | Client | Server / API | Notes |
|-------|:------:|:------------:|-------|
| UI locale / currency preference | ● | optional persist | Cookie |
| Auth session | token via httpOnly | ● | No secrets in bundle |
| Cart lines | optimistic UI | ● authoritative | Reservation on checkout |
| Inventory | display only | ● | Never trust client stock |
| Pricing / promos | display | ● revalidate | Server-side promo validation |
| Checkout draft | form state | ● submit idempotent | |
| AI chat transcript | session | ● | Disclaimers required |
| Wishlist | ● + sync | ● if auth | |
| Compare list | ● | optional | Cap N items |

---

## 6. Backend API dependency map (Laravel `/api/v1`)

| Domain | Endpoints (illustrative) | Used by |
|--------|--------------------------|---------|
| Catalog | `GET /products`, `/products/{slug}`, `/categories`, `/brands` | Shop, PDP, Home |
| Search | `GET /search`, AI interpret | Search, Header |
| Cart | `GET/POST/PATCH/DELETE /cart` | Cart, Header bag |
| Checkout/Orders | `POST /checkout`, `GET /orders/*`, track | Checkout, Account, Tracking |
| Payments | `POST /payments/intents` idempotent | Checkout |
| Customers/Addresses | CRUD | Account, Checkout |
| Wishlist | CRUD | Wishlist, PDP |
| AI | `POST /ai/chat`, `/ai/compare` | AI surfaces |
| CMS | journal, policies, deals | Content pages |
| Support | tickets / contact | Help, Contact, Corporate |
| B2B | `POST /corporate/inquiries` | Corporate |

---

## 7. Asset migration plan

| Source | Plan |
|--------|------|
| 321 `lh3.googleusercontent.com` URLs | Inventory → download/replace with owned assets in S3-compatible storage |
| PNG screenshots | Keep in `/Design` only; do not ship as production UI |
| Google Fonts CDN | Self-host approved fonts |
| Material Symbols | Self-host subset or SVG sprite |
| Tailwind CDN | Replace with built Tailwind in Next.js |
| No local Design assets | Create `apps/storefront/public` + media pipeline |

---

## 8. Priority implementation sequence

1. **Decisions:** brand, fonts, color mapping, PDP/catalog canonical  
2. **Tokens + ui primitives**  
3. **Layouts + Header/Footer**  
4. **ProductCard + Shop/Category**  
5. **PDP + Cart**  
6. **Checkout + orders (real states)**  
7. **Auth + Account**  
8. **AI floating + `/ai` + search**  
9. **Wishlist, Compare, Deals**  
10. **Journal, Support, Policies, Corporate**  

---

## 9. Open decisions & blockers

| ID | Decision | Blocks |
|----|----------|--------|
| D1 | Brand: ShopMind-only vs house brand config | Copy, auth, checkout |
| D2 | Fonts: approved Manrope/DM Serif vs Stitch Playfair/Jakarta | Tokens |
| D3 | Color mapping table finalization | UI polish |
| D4 | PDP canonical = Variant B? | PDP build |
| D5 | Shop canonical = Catalogy (flagship → Brand)? | Shop IA |
| D6 | Corporate: synthesize from Contact vs new Stitch | Template 15 |
| D7 | Privacy/Terms content ownership | Legal routes |
| D8 | Image rights for remote Stitch images | Production media |
| D9 | Meilisearch/Redis/Docker availability on machine | Search/queues later |

**Non-blockers for Phase 01 skeleton:** Admin UI designs (out of storefront Phase 00).
