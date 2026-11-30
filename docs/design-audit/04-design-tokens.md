# 04 — Design Tokens Extraction

**Sources inspected:** Tailwind inline configs in Stitch HTML (primary sample: `01.Homepage.html`; cross-checked presence across 28 HTML files).  
**Screenshots:** Used as visual corroboration only; PNG crops are not reliable for measuring desktop spacing.

---

## 1. Extracted from Stitch exports

### 1.1 Color tokens (Material-style semantic map)

| Token | Hex (export) | Role in UI |
|-------|--------------|------------|
| `background` / `surface` / `surface-bright` | `#FAF9F6` | Page background |
| `surface-container-lowest` | `#FFFFFF` | Cards, inputs on surface |
| `surface-container-low` | `#F4F3F1` | Soft bands |
| `surface-container` | `#EFEEEB` | Panels |
| `surface-container-high` | `#E9E8E5` | Elevated panels |
| `surface-container-highest` / `surface-variant` | `#E3E2E0` | Strongest container / borders-ish |
| `on-background` / `on-surface` | `#1A1C1A` | Primary text |
| `on-surface-variant` | `#484555` | Secondary text |
| `outline` | `#797587` | Borders / muted icons |
| `outline-variant` | `#C9C4D8` | Subtle dividers |
| `primary` | `#3E05C3` | Strong violet actions/text |
| `primary-container` | `#5634D9` | AI violet fills |
| `on-primary` | `#FFFFFF` | Text on primary |
| `primary-fixed` | `#E5DEFF` | Soft violet chips |
| `on-primary-fixed` / variants | `#1B0063`, `#451AC9`, `#CFC6FF` | Fixed violet text/accents |
| `inverse-primary` | `#C9BFFF` | On dark bars |
| `secondary` | `#9D4300` | Promo brown/orange family |
| `secondary-container` | `#FD761A` | Promo / bag badge |
| `secondary-fixed` / dim | `#FFDBCA`, `#FFB690` | Soft promo |
| `error` | `#BA1A1A` | Errors |
| `error-container` | `#FFDAD6` | Error backgrounds |
| `inverse-surface` | `#2F312F` | Utility bar / dark hero scrim |
| `inverse-on-surface` | `#F2F1EE` | Text on inverse |

Additional keys exist in full MD3 dump (`tertiary*`, `surface-dim`, `surface-tint` `#5E3EE1`, etc.) — present in configs; use only if mapped intentionally.

### 1.2 Typography

| Role | Family (export) | Notes |
|------|-----------------|-------|
| Headlines | **Playfair Display** | Weights 500–700; italic used in heroes |
| Body / labels / price | **Plus Jakarta Sans** | 400–700 |
| Exception | **Be Vietnam Pro** | Only order confirmation + tracking |
| Icons | **Material Symbols Outlined** | Variable opsz/wght/FILL |

**Scale (desktop tokens from homepage config):**

| Token | Size | Line height | Weight |
|-------|------|-------------|--------|
| `headline-2xl` | 56px | 64px | 600 |
| `headline-xl` | 40px | 48px | 600 |
| `headline-lg` | 32px | 40px | 500 |
| `headline-md` | 24px | 32px | 500 |
| `headline-sm` | 20px | 28px | 600 |
| `body-xl` | 18px | 28px | 400 |
| `body-lg` | 16px | 24px | 400 |
| `body-md` | 14px | 20px | 400 |
| `label-lg` | 14px | 20px | 600 |
| `label-md` | 12px | 16px | 500 |
| `label-sm` | 11px | 14px | 600 |
| `price-display` | 20px | 24px | 700 |

Mobile headline tokens also defined (`headline-*-mobile`).

**Bangla:** UI strings include বাংলা; **no Bangla font family** declared in exports.

### 1.3 Spacing

| Token | Value |
|-------|-------|
| `space-xs` | 0.25rem |
| `space-sm` | 0.5rem |
| `space-md` | 1rem |
| `space-lg` | 1.5rem |
| `space-xl` | 2.5rem |
| `gutter-sm` | 1rem |
| `gutter` | 1.5rem |
| `margin-sm` | 1.25rem |
| `margin` | 3rem |

### 1.4 Radius

| Token | Value |
|-------|-------|
| DEFAULT | 0.25rem |
| lg | 0.5rem |
| xl | 0.75rem |
| full | 9999px (pills, search, chips) |

Rounded-2xl used heavily in markup for cards/heroes (Tailwind default scale).

### 1.5 Shadows (observed in markup)

- Soft header: `0_1px_8px_rgba(0,0,0,0.04)` / similar with `26,28,26` alpha  
- Stronger hero/card: `shadow-xl`, `shadow-lg`, `shadow-md`, `shadow-sm`  
- Avoid multi-layer glow; exports are relatively restrained

### 1.6 Layout grid

- Canvas: `max-w-[1440px]` common; checkout/order pages use ~1200–1360  
- Horizontal padding: `px-margin` / `px-margin-sm`  
- Product grids: responsive `grid-cols-*` (1 / 2 / 3 / 4 patterns)  
- Homepage category bento: asymmetric spans  

### 1.7 Breakpoints

Exports use Tailwind defaults via CDN (`sm`, `md`, `lg`, `xl`) — **not custom-declared** in inspected configs. Implementation should define explicit tokens matching audit targets: 390 / 768 / 1280 / 1440.

### 1.8 Component-oriented variants (observed)

**Buttons**

- Primary filled (violet / inverse)  
- Secondary ghost / backdrop on hero  
- Pill shape (`rounded-full`) dominant  
- Promo/secondary-container orange for cart badges  

**Inputs**

- Pill search with leading AI icon  
- Standard form fields on checkout/auth/contact  
- Filter checkboxes/chips on PLP/AI search  

**Cards**

- Product cards with image, price (৳), ATC  
- Soft surface-container backgrounds  
- AI recommendation cards in chat  

**Navigation**

- Fixed header + utility bar  
- Desktop link row; mobile implied collapse (no separate mobile homepage export)  
- Account dashboard sidebar  

**Icons**

- Material Symbols only (no local SVG set)

### 1.9 Responsive behavior (export-level)

- `hidden lg/xl/md` progressive disclosure of nav/utility  
- Mobile AI: dedicated `mobile_tab` shell with bottom nav  
- Safe-area helpers on mobile AI (`pt-safe`, `pb-safe`)  

---

## 2. Approved ShopMind AI design system (canonical target)

| Token | Approved value |
|-------|----------------|
| Warm Ivory | `#FAF9F6` |
| White | `#FFFFFF` |
| Soft Cream | `#F3F0E9` |
| Charcoal | `#171717` |
| Gray | `#666666` |
| Border | `#E8E6E1` |
| AI Violet | `#5634D9` |
| Soft Violet | `#F2EFFF` |
| Promo Orange | `#F97316` |
| Success Green | `#16835D` |
| Error Red | `#C83B3B` |
| UI font | **Manrope** |
| Editorial font | **DM Serif Display** |
| Bangla fallbacks | Required (not specified as exact family in master brief) |

---

## 3. Explicit differences (do not silently change)

| Area | Stitch export | Approved | Flag |
|------|---------------|----------|------|
| Primary violet | `#3E05C3` (+ container `#5634D9`) | `#5634D9` as AI Violet | **P0 decision:** map primary → approved violet or keep dual primary/container |
| Text charcoal | `#1A1C1A` | `#171717` | Near-miss; standardize on approved |
| Gray text | `#484555` / `#797587` | `#666666` | Different scale |
| Border | `#E3E2E0` / outline violet-gray | `#E8E6E1` | Different |
| Soft cream | `#F4F3F1` / `#EFEEEB` | `#F3F0E9` | Near family, not equal |
| Soft violet | `#E5DEFF` | `#F2EFFF` | Different |
| Promo orange | `#FD761A` | `#F97316` | Near-miss |
| Error | `#BA1A1A` | `#C83B3B` | Different |
| Success | Rare / not systematic | `#16835D` | **Missing** in exports |
| Body font | Plus Jakarta Sans | Manrope | **Conflict** |
| Display font | Playfair Display | DM Serif Display | **Conflict** |
| Extra font | Be Vietnam Pro (2 pages) | Not approved | Remove in impl |
| MD3 token explosion | 40+ semantic colors | 11 named brand colors | Need mapping table in tokens package |

### Recommended mapping (proposal — pending approval)

| Approved | Maps from export |
|----------|------------------|
| Warm Ivory `#FAF9F6` | `background` / `surface` |
| White `#FFFFFF` | `surface-container-lowest` |
| Soft Cream `#F3F0E9` | replace `surface-container-low` usage |
| Charcoal `#171717` | replace `on-surface` |
| Gray `#666666` | replace `on-surface-variant` (with outline hierarchy TBD) |
| Border `#E8E6E1` | replace `surface-container-highest` / outline-variant borders |
| AI Violet `#5634D9` | use as `primary` ( demote `#3E05C3` ) |
| Soft Violet `#F2EFFF` | replace `primary-fixed` |
| Promo Orange `#F97316` | replace `secondary-container` |
| Success `#16835D` | **new** token |
| Error `#C83B3B` | replace `error` |

Typography proposal: implement **approved Manrope + DM Serif**; retain Stitch **size/weight scale** as the type rhythm.

---

## 4. Implementation notes

- Build `packages/design-tokens` (or `apps/storefront/src/styles/tokens.css`) from **approved** values after decision log.  
- Do not ship Tailwind CDN in production.  
- Preserve export spacing/radius/type scale unless usability audit forces change.  
- Document any intentional deviation from Stitch visuals in an ADR.
