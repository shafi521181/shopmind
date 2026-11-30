# Master feature inventory

Audit date: 2026-11-20. Audit only. No features were implemented.

Evidence is limited to routes, services, admin routes, storefront adapters, and prior checkpoint tests that this audit re-read. A screen in `admin/src/routes/index.tsx` is not treated as a completed feature. Local API checked this audit: `GET http://127.0.0.1:8001/api/v1/health` returned HTTP 200 in 66 ms.

Status key: COMPLETE, PARTIAL, UI ONLY, BACKEND ONLY, NOT STARTED, BLOCKED, UNVERIFIED.

No original feature is COMPLETE. Storefront cart, checkout, homepage, deals, wishlist, and AI still have fixture adapters. Backend commerce and admin APIs are much further along than the storefront.

## Original 29 features

| # | Feature | Status | Evidence | Working | Missing | Dependencies | Priority | Effort | Checkpoint |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Homepage & CMS | PARTIAL | `backend/routes/api.php` `cms/*`; admin `content/cms/*`; `storefront/src/services/cms-page.ts` returns `source: "fixture"` | Staff CMS pages, homepage, articles, sections | Storefront homepage still fixture-capable; journal copy says articles fall back to Design fixtures | Published CMS pages | A | 1–2 weeks | SF-1 |
| 2 | Product catalog & variants | PARTIAL | Staff catalog CRUD and variant routes; `ProductQueryService`; admin product editor; public `catalog/products` | Admin PIM, public list/detail, default variant on cards | Storefront add-to-cart does not use the cart API; deals pages still use design fixtures | Live catalog flag | B | 1–2 weeks | SF-1 |
| 3 | Advanced filters | PARTIAL | Public catalog facets route; storefront catalog service | Facets when fixtures are off | Not every merchandising filter is proven on deals/category design views | Catalog API | B | 3–5 days | SF-1 |
| 4 | Cart & wishlist | PARTIAL | `api.php` `cart/*`; no `wishlist` route in `api.php`; `storefront/src/services/cart.ts` uses fixture products and `FIXTURE_COUPONS`; `WishlistProvider` initial `source: "fixture"` | Guest/customer cart API on the backend | Storefront cart and wishlist are not the cart API; wishlist is not persisted | Cart API, account | A | 1–2 weeks | SF-2 |
| 5 | Checkout — COD and online payment | PARTIAL | Checkout session routes; `PaymentService`; SSLCommerz and bKash clients; COD staff routes; `storefront/src/services/checkout.ts` returns `source: "fixture"` | Backend session, quote, submit, initiate, webhooks, COD collect | Storefront checkout is a fixture adapter. Live provider credentials were not exercised | Cart API, payment env | A | 2–3 weeks | SF-2 |
| 6 | Customer account | PARTIAL | `auth/*` register, login, OTP, sessions; storefront account routes exist | API auth | Account order history and addresses were not proven against the live API in this audit | Auth | A | 1 week | SF-3 |
| 7 | Order management | PARTIAL | `staff/orders` list, notes, cancel, allocate, pick, pack, ship, deliver; admin `commerce/orders` | Staff order API and screens | One order in the dev database from P1 counts. Storefront tracking not proven live | Checkout | A | 1–2 weeks | SF-3 |
| 8 | Inventory | PARTIAL | `staff/inventory` warehouses, balances, movements, POs, receipts, counts, alerts; admin inventory routes | Staff inventory API and screens | Storefront stock is display-only until cart reserves live stock | Catalog | B | 1 week | COM-1 |
| 9 | Shipping & returns | PARTIAL | Shipping quote and serviceability; return authorize/receive/inspect/refund routes; fixture shipping methods in storefront cart/checkout | Backend workflow | Storefront returns and shipping quotes are not proven live | Orders, payments | A | 1–2 weeks | COM-1 |
| 10 | AI shopping assistant | PARTIAL | `ai/sessions` chat and stream; `ShoppingAssistantService` falls back to sandbox; `SandboxAiProvider` returns a fixed catalog sentence; admin `ai/providers` | Sandbox chat, usage rows, prompt guard | Live OpenAI only when enabled and keyed. Storefront AI fixtures flag remains | OpenAI env | F | 1–2 weeks | AI-1 |
| 11 | AI semantic search | PARTIAL | `SemanticSearchService`; `MeilisearchCatalogSearchIndex`; classic MySQL fallback | Intent extraction plus catalog grounding | Storefront `/search` is catalog search, not proven as `/ai/search`. Meilisearch availability was not rechecked | Catalog, optional Meilisearch | F | 1 week | AI-1 |
| 12 | AI product description generation | PARTIAL | Staff `ai-suggest`; `ProductAiAssistService` returns a reason when OpenAI credentials are absent | Refusal without credentials | No verified live generation in this audit | OpenAI env | F | 3–5 days | AI-1 |
| 13 | SEO management | PARTIAL | CMS SEO admin route `content/cms/seo`; public CMS pages | CMS SEO fields | Sitemap, canonical, and social tags were not re-verified page by page | CMS | E | 3–5 days | SF-1 |
| 14 | GA4 & Meta CAPI | NOT STARTED | No GA4 or CAPI service under `backend/app` | None | Measurement protocol and CAPI | Pixel IDs, consent | I | 1–2 weeks | POST |
| 15 | Coupons & flash sales | PARTIAL | `PromotionEngine` `is_flash_sale`; admin coupons, flash, campaigns | Staff promotion API | Storefront coupons are `FIXTURE_COUPONS`. Deals views import design fixtures | Cart | C | 1 week | SF-2 |
| 16 | AI review summary | NOT STARTED | Review moderation routes exist. No summary service under `backend/app/Services/Ai` | Moderation only | Summary generation | Reviews with text | G | 1 week | POST |
| 17 | AI demand forecasting | NOT STARTED | Inventory alerts exist. No forecast service | Heuristic alerts only | Forecast model and admin forecast | Order history | G | 2–4 weeks | POST |
| 18 | AI visual search | NOT STARTED | No visual-search class under `backend/app` | None | Image embedding provider | Provider | G | 3–5 weeks | POST |
| 19 | AI recommendations | PARTIAL | `POST /ai/recommend`; `RecommendationService` reuses semantic search; admin `ai/recommendations` | Catalog-grounded suggestions in sandbox | Not a learned recommender. Storefront placement not proven | Catalog | F | 1 week | AI-1 |
| 20 | Abandoned cart recovery | PARTIAL | Staff list and mark-recovery routes; admin `growth/promotions/abandoned` | Staff can list and mark | No verified scheduled email or SMS sender | Queue, mail | H | 1–2 weeks | POST |
| 21 | Loyalty & referral | PARTIAL | `LoyaltyService`, `ReferralService`, rewards routes; admin loyalty, referrals, gift cards | Staff config and ledgers | Storefront earn, redeem, and referral links not proven | Orders | H | 2 weeks | POST |
| 22 | CRM segmentation | PARTIAL | Segment index, store, evaluate, members; admin `customers/segments` | Rule segments | Not a full CDP or campaign send | Customers | H | 1–2 weeks | POST |
| 23 | Campaign analytics | PARTIAL | `staff/analytics`; admin analytics sales, products, customers, campaigns | Aggregate endpoints | Dev dataset is tiny (P1: 1 order). Cached analytics must stay labeled | Orders | H | 1 week | POST |
| 24 | Multi-warehouse | PARTIAL | Warehouses, transfers, allocations; admin warehouses and transfers | Multi-warehouse data model | Dev data had 1 warehouse in P1 counts | Inventory | H | 1–2 weeks | POST |
| 25 | B2B pricing | PARTIAL | `staff/b2b` companies and admin RFQ, quotations, pricing, receivables | Staff B2B API and screens | Storefront corporate pages use fixtures (`corporate.ts` `source: "fixture"`) | Catalog, customers | H | 2–3 weeks | POST |
| 26 | POS | PARTIAL | `staff/pos` routes; admin checkout, shifts, sales, returns, close; F1.3 services | Register, cart, sale, return services | Not device-certified. Not re-run in a browser in this audit | Inventory, payments | H | 2 weeks | POST |
| 27 | PWA | NOT STARTED | No manifest or service worker in storefront TS/JSON | None | Installable app, offline shell | Storefront | I | 1 week | POST |
| 28 | International currency | NOT STARTED | `shopmind.php` default currency BDT. `currency_code` is stored. No FX service | BDT prices | Conversion, rounding, display switcher | FX source | I | 2–3 weeks | POST |
| 29 | AI fraud scoring | NOT STARTED | No fraud class under `backend/app` | None | Score, rules, review queue | Payments, orders | I | 2–4 weeks | POST |

## Additional features

| Feature | Status | Evidence | Working | Missing | Priority | Effort | Checkpoint |
|---|---|---|---|---|---|---|---|
| Omnichannel inbox | PARTIAL | Conversations API; admin `customers/inbox` | Website channel (`WebsiteChannelProvider`) | Live social send | D | 1 week | OPS-1 |
| Facebook Messenger | BLOCKED | `CrmChannel::Messenger`; `ChannelProviderManager::liveOrUnavailable` ignores the ready flag and returns `UnavailableLiveChannelProvider` | Enum, consent purpose, config shape | Official adapter. Code comment: real adapters ship only with docs and credentials; never fake sends | H | Blocked on provider | POST |
| Instagram Messaging | BLOCKED | Same manager, Instagram branch | Config readiness check | Official adapter | H | Blocked | POST |
| WhatsApp Business | BLOCKED | Same manager, WhatsApp branch needs token and phone number id, then still returns unavailable | Config readiness check | Cloud API send/receive adapter | H | Blocked | POST |
| LinkedIn Messaging | NOT STARTED | Not in `CrmChannel` | None | No official messaging API in this codebase | H | Not feasible as built | POST |
| TikTok Messaging | NOT STARTED | Not in `CrmChannel` | None | No adapter | H | Not feasible as built | POST |
| AI automatic reply | PARTIAL | Conversation `ai-mode`; sandbox assistant | Mode flag and sandbox text | Live auto-send on social channels | F | 1 week after AI-1 | AI-1 |
| AI approval required reply | PARTIAL | `ai-suggestions/{id}/approve` and `reject` | Queue endpoints and admin approvals page | Not proven against a live provider suggestion | F | 3–5 days | AI-1 |
| Human only reply | PARTIAL | Conversation messages and handoff routes | Staff reply on website conversations | Social channels blocked | D | 3–5 days | OPS-1 |
| Product comparison | PARTIAL | `POST /ai/compare`; storefront `/compare` | Endpoint plus a compare page | Page not proven on live products | E | 3–5 days | SF-1 |
| Media library | PARTIAL | Admin catalog media and CMS media; `CmsMediaLibraryService` | Upload service exists (M8 parse fix) | Not re-tested this audit | D | 2–3 days | OPS-1 |
| Blog and journal | PARTIAL | Public `cms/articles`; admin articles; `BlogGridSection` fixture fallback text | Article API | Storefront journal still falls back to Design fixtures | E | 3–5 days | SF-1 |
| Staff and RBAC | PARTIAL | `staff:` middleware; admin users, RBAC, matrix, SoD | Permission checks on staff routes | This audit did not re-click the matrix | D | 3–5 days verify | OPS-1 |
| Audit logs | PARTIAL | Admin `admin/settings/audit`; P1 benchmark included `audit_events` | List API | Export/retention policy not re-tested | D | 2 days | OPS-1 |
| Notifications | PARTIAL | Admin notification templates; customer notification page exists | Template screens | Delivery (mail/SMS) not proven | D | 1 week | OPS-1 |
| Webhooks and integrations | PARTIAL | Payment webhook and channel webhook routes; admin webhooks and integrations pages | Inbound payment webhook route | Channel webhook cannot complete delivery while providers are unavailable. Generic outbound subscriptions not proven | I | 1–2 weeks | POST |

## Counts

| Scope | COMPLETE | PARTIAL | UI ONLY | BACKEND ONLY | NOT STARTED | BLOCKED | UNVERIFIED |
|---|---|---|---|---|---|---|---|
| Original 29 | 0 | 22 | 0 | 0 | 7 | 0 | 0 |
| Additional 16 | 0 | 11 | 0 | 0 | 2 | 3 | 0 |
| Total 45 | 0 | 33 | 0 | 0 | 9 | 3 | 0 |

UI ONLY is zero because every listed UI also has some backend, fixture adapter, or explicit block. Wishlist has no API; it is called out inside Cart & Wishlist, which stays PARTIAL because the cart API exists.
