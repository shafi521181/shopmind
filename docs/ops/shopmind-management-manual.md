# ShopMind AI — Frontend & Backend Management Manual

**Audience:** Store operators + developers  
**Language:** English (with Bangla section cues)  
**Scope:** How the storefront is controlled from Admin + Laravel API  
**Last updated:** 2026-11-26

---

## ০. এক নজরে / At a glance

ShopMind AI is a **single-vendor** eCommerce stack. Customers shop on the **Storefront**. Staff manage catalog, content, orders, and growth from the **Admin Panel**. The **Laravel API** is the source of truth — the Admin UI never “hides” security; the API enforces permissions.

```
Admin (5174)  ──staff APIs──►  Laravel API (8000)  ──MySQL──┐
Storefront (3000) ──public APIs─────────────────────────────┘
```

| App | Who uses it | Local URL |
|-----|-------------|-----------|
| **Storefront** | Customers | http://127.0.0.1:3000 |
| **Admin Panel** | Staff / ops | http://127.0.0.1:5174 |
| **Backend API** | Both apps (server) | http://127.0.0.1:8000 |

Health check: http://127.0.0.1:8000/api/v1/health

---

## 1. How control works (data flow)

### Operator mental model

1. You log into **Admin**.
2. You create/edit something (product, homepage section, coupon…).
3. Admin calls **`/api/v1/staff/...`** with your staff session.
4. Laravel checks your **permission**, writes **MySQL**.
5. Storefront reads **public** APIs (`/catalog`, `/cms`, promotions…) and shows only **published / active** data.

```mermaid
flowchart LR
  Op[Staff in Admin] -->|Sanctum cookie| API[Laravel /api/v1/staff]
  API --> DB[(MySQL)]
  SF[Storefront] -->|GET /catalog /cms …| API
  DB --> API
```

### Golden rules

| Rule | Meaning |
|------|---------|
| **MySQL is truth** | Prices, stock, publish status come from the API — not from Design HTML or fixtures in production. |
| **Draft ≠ live** | Unpublished CMS / products never appear on the storefront. |
| **UI ≠ authorization** | Hiding a menu item is not security; backend `staff:*` middleware is. |
| **No invented facts** | Do not invent stock, delivery, warranty, or payment outcomes in copy or AI replies. |
| **Single vendor** | One catalog, one inventory pool — no marketplace sellers. |
| **Secrets stay server-side** | Payment / AI keys only in `backend/.env` — never `NEXT_PUBLIC_*` or `VITE_*`. |

---

## 2. Local runbook (developers)

Open PowerShell from the project root: `E:\laragon\www\ShopMind AI`

```powershell
# 1) API
cd backend
php artisan serve --host=127.0.0.1 --port=8000

# 2) Storefront (new terminal)
cd storefront
npm run dev

# 3) Admin (new terminal)
cd admin
npm run dev
```

**Env alignment (names only):**

| App | Key vars |
|-----|----------|
| Storefront | `NEXT_PUBLIC_API_BASE_URL`, `NEXT_PUBLIC_API_ORIGIN`, `NEXT_PUBLIC_INTEGRATION_MODE` (`live` / `hybrid` / `fixture`) |
| Admin | `VITE_API_BASE_URL`, `VITE_API_ORIGIN`, optional `VITE_DEV_API_PROXY` |
| Backend | `APP_URL`, `FRONTEND_URL`, `ADMIN_URL`, `SANCTUM_STATEFUL_DOMAINS`, DB, `CMS_STOREFRONT_REVALIDATE_URL` |

Keep API origin **one** value everywhere (docs: **8000**). If storefront shows fixtures instead of live CMS/catalog, set integration mode to `live` and turn off domain fixture flags.

**Code entry points:**

| Layer | Path |
|-------|------|
| Admin routes | `admin/src/routes/index.tsx` |
| Admin sidebar | `admin/src/config/navigation.ts` |
| API map | `backend/routes/api.php` |
| Storefront homepage | `storefront/src/services/homepage.ts` |
| Storefront CMS | `storefront/src/services/live/cms-api.ts` |
| Storefront catalog | `storefront/src/services/live/catalog-api.ts` |

---

## 3. Admin map — what controls the storefront

Login: http://127.0.0.1:5174  
Sidebar is UX only; each screen still needs the matching staff permission.

### 3.1 Dashboard

| Menu | Controls storefront? |
|------|----------------------|
| Executive Overview | No — read-only KPIs |

### 3.2 Products & Catalog → Storefront shop / PDP / search

| Admin area | Path (approx.) | What customers see |
|------------|----------------|--------------------|
| Products | `/commerce/catalog/products` | Only **published** products |
| Product editor | `.../products/:id` | Title, media, variants, price, SEO |
| Categories | `.../categories` | Category pages + homepage tiles (if flagged) |
| Brands | `.../brands` | Brand pages |
| Attributes | `.../attributes` | Filters / variants |
| Media / Bulk | `.../media`, `.../bulk` | Images; mass publish/archive |

**API:** `staff/catalog/*` → public `GET /api/v1/catalog/*`

### 3.3 Inventory → Availability at cart/checkout

Stock, warehouses, movements, reservations, POs, alerts.  
Checkout and cart use **server inventory** — never invent “in stock” in marketing copy.

### 3.4 Orders → Customer account & tracking

Order list + detail: allocate → pick → pack → dispatch, returns/refunds.  
Customers see status under account / track order after you update the order.

### 3.5 POS

In-store registers and sales share the **same** catalog/inventory/orders ledger (not a separate shop).

### 3.6 Customers, Support, B2B

| Area | Storefront link |
|------|-----------------|
| Customers / 360 | Accounts from storefront auth |
| Segments / Inbox | CRM targeting & conversations |
| Support tickets | Help requests from storefront |
| B2B companies / quotes | Corporate pricing when company is linked |

### 3.7 Marketing & growth → Deals, coupons, loyalty

| Area | Storefront effect |
|------|-------------------|
| Campaigns / Coupons / Flash | Active campaigns + cart quote / discount |
| Abandoned carts | Recovery emails/links (server config) |
| Loyalty / gift cards / referrals | Account rewards (`/me/rewards`) |

Approvals may be required (`promotions.approve`) before a campaign goes live.

### 3.8 Website & CMS → Homepage, menus, journal

| Area | Path | Storefront |
|------|------|------------|
| Homepage builder | `/content/cms/homepage` | Home sections |
| Visual builder | `/content/cms/visual/:pageId` | Draft → submit → **approve** → **publish** |
| Navigation | `/content/cms/navigation` | Header / footer menus |
| Articles | `/content/cms/articles` | Journal / blog |
| Media / Forms / SEO / Schedules | under `/content/cms/*` | Assets, contact forms, redirects, timed publish |
| Reviews moderation | `/content/reviews` | Published reviews on PDP |

**CMS permissions:** view `cms.view` · edit `cms.manage` · publish `cms.publish`

### 3.9 AI Operations

Providers, usage, sessions, approvals, search analytics.  
Storefront assistant uses public `/api/v1/ai/*`. Keys live only in backend env. Classic browse/checkout must work **without** AI.

### 3.10 Finance, Analytics, Settings, Staff

| Area | Effect |
|------|--------|
| Finance / Analytics | Ledgers & reports; payment toggles affect checkout |
| Payments / Shipping / FX / Tracking settings | Methods, rates, currencies, analytics readiness |
| Staff users + RBAC | Who can publish catalog/CMS/promotions |
| Feature flags / notifications / webhooks | Ops toggles |

---

## 4. Day-to-day workflows (operators)

### A) Homepage change দেখানো

1. Admin → **Website & CMS → Homepage** (or Visual Builder).
2. Edit sections (hero slider, categories, flash/deals, banners…).
3. **Submit** for review if required.
4. User with **Publish** rights → **Approve** → **Publish** (or schedule).
5. Open storefront `/` and hard-refresh.  
   If revalidation URL is configured, publish can refresh Next.js cache automatically.

### B) New product live করা

1. **Products → Add / Edit**.
2. Fill variants, real stock, media, category, brand.
3. Set status → **Published**.
4. Check storefront Shop / product URL.

### C) Flash / deal চালু করা

1. **Marketing → Campaigns / Flash / Coupons**.
2. Configure rules → submit → approve if needed → **Activate**.
3. Confirm on homepage vault/deals and in cart totals.

### D) Order fulfill করা

1. **Orders** → open order.
2. Follow fulfillment steps (allocate → pick → pack → dispatch).
3. Customer tracking/account updates from the same order record.

### E) Menu / footer আপডেট

1. **CMS → Navigation**.
2. Edit location (header/footer) → publish.
3. Storefront reads `GET /cms/navigation/{location}`.

---

## 5. API cheat sheet (developers)

All under **`/api/v1`**.

| Audience | Prefix | Examples |
|----------|--------|----------|
| Public storefront | `/catalog`, `/cms`, `/ai`, `/promotions/...` | Published catalog & homepage |
| Guest / customer commerce | `/cart`, `/checkout`, `/auth` | Cart & login |
| Logged-in customer | `/customer`, `/me` | Orders, wishlist, rewards |
| Staff only | `/staff/...` | Catalog, CMS, orders, promotions, AI, finance |

Staff middleware examples: `staff:catalog.manage`, `staff:cms.publish`, `staff:orders.manage`.

**Auth:** Laravel Sanctum SPA (cookie + CSRF). Bootstrap with `/sanctum/csrf-cookie`.

---

## 6. Roles & permissions (RBAC)

**System roles (seeded):** `admin`, `manager`, `support`  
**UI:** Admin → Staff / RBAC screens  
**Source of truth:** Backend roles + `staff:{slug}` middleware

Common permission families:

| Family | Typical use |
|--------|-------------|
| `catalog.manage` | Products, categories, brands, reviews |
| `inventory.manage` (+ approve) | Stock movements |
| `orders.manage` | Fulfillment, returns |
| `cms.view` / `manage` / `publish` | Content workflow |
| `promotions.manage` / `approve` | Campaigns |
| `crm.*` / `tickets.manage` | Customers & support |
| `ai.view` / `ai.manage` | AI ops |
| `settings.manage` / `security.*` / `audit.view` | Governance |
| `finance.*` / `analytics.*` / `pos.*` / `b2b.*` / `loyalty.manage` | Specialty modules |

---

## 7. Frontend ↔ backend responsibility split

| Concern | Storefront | Admin | Backend |
|---------|------------|-------|---------|
| Browse / cart / checkout UI | ✅ | — | ✅ authoritative totals |
| Publish product / CMS | — | ✅ | ✅ validate + persist |
| Stock & reservations | display only | manage | ✅ |
| Promotions | display + apply UX | configure | ✅ quote engine |
| AI chat UI | ✅ | ops/config | ✅ providers + policy |
| Design HTML in `/Design` | reference only | never edit for live content | — |

---

## 8. Troubleshooting

| Symptom | Check |
|---------|--------|
| Homepage not updating | CMS published? Storefront `live` mode? Revalidate URL/secret? Hard refresh |
| Product missing on shop | Status **published**? Category visible? API `GET /catalog/products` |
| Admin 403 | Staff role permissions; not just sidebar visibility |
| CORS / login fails | `SANCTUM_STATEFUL_DOMAINS`, `FRONTEND_URL`, `ADMIN_URL`, API origin match |
| Wrong prices/stock | Inventory + promotions on API — not storefront fixtures |
| AI empty / errors | Backend AI env + live-call flags; browse must still work |

---

## 9. Related docs

| Doc | Topic |
|-----|-------|
| `docs/architecture/system-overview.md` | System principles |
| `docs/architecture/development-environments.md` | Ports & commands |
| `docs/architecture/api-conventions.md` | `/api/v1` conventions |
| `docs/admin/checkpoint-f1-4-route-mapping.md` | Admin nav ↔ routes |
| `docs/architecture/phase-20-cms-seo-promotions-rewards.md` | CMS / promos |
| `docs/architecture/phase-24-admin-commerce-operations.md` | Catalog / orders admin |
| `docs/architecture/phase-27-admin-governance-security-settings.md` | Staff / settings |
| `docs/ops/staging-deployment-checklist.md` | Staging checklist |

---

## 10. Quick Bangla cheat sheet

| কাজ | কোথায় |
|-----|--------|
| হোমপেজ বদলানো | Admin → CMS → Homepage / Visual Builder → Publish |
| প্রোডাক্ট লাইভ | Catalog → Products → Published |
| ক্যাটাগরি / ব্র্যান্ড | Catalog → Categories / Brands |
| অফার / কুপন | Marketing → Campaigns / Coupons / Flash |
| অর্ডার ডেলিভারি | Orders → Order detail |
| মেনু | CMS → Navigation |
| কাস্টমার সাপোর্ট | Customers / Support tickets |
| দোকান দেখা | http://127.0.0.1:3000 |
| ম্যানেজমেন্ট | http://127.0.0.1:5174 |

**মনে রাখবেন:** লাইভে যা দেখাবে তা শুধু **Published / Active** ডেটা — ড্রাফট Admin-এই থাকে।
