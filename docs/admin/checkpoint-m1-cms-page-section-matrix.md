# Checkpoint M1 — CMS Page & Section Control Matrix

**Date:** 2026-11-17  
**Sources:** `VisualBuilderPage.tsx`, `SectionBuilderPage.tsx`, `publishableSections.ts`, `CmsPageController`/`CmsPageService`, `shopmind.php` CMS config, `CmsPageBridge` / DesignViews, browser `/content/cms` + `/content/cms/visual/3`

## Surfaces

| Surface | Route | Role |
|---------|-------|------|
| Page directory | `/content/cms` | List + workflow buttons; **Form editor** links prominent |
| Visual builder | `/content/cms/visual/:pageId` | Primary canvas + DnD outline + inspector |
| Form editor | `/content/cms/builder?page=` | Schema forms + Up/Down (no DnD) |
| Homepage manager | `/content/cms/homepage` | Opens Form editor by default (not Visual) |

## Section control matrix

| Control | Status | Evidence |
|---------|--------|----------|
| Add Section | WORKING | Visual library → upsert; Form save section |
| Edit Section | PARTIALLY | Local inspector patches; persist on Save draft / Save section |
| Move Up / Down | WORKING | Toolbar + Form move + `reorderSections` |
| Drag and Drop | PARTIALLY | `@dnd-kit` in outline; disabled without `section.id` / `cms.manage` |
| Show / Hide | WORKING | Hide → `setSectionEnabled`; visibility checkboxes |
| Duplicate | WORKING | Requires persisted id |
| Delete | WORKING | Confirm → `deleteSection` |
| Save Draft | WORKING | Visual “Save draft” |
| Preview | PARTIALLY | Visual storefront preview token; Form uses weaker API path UX |
| Publish | PARTIALLY | Needs `cms.publish`; approval gate default true |
| Revision History | PARTIALLY | Strip + rollback; not full history browser |

**Browser (Help Center visual/3):** Add, Hide, Dup, Del, Up, Down, Drag handles, Save draft, Preview, Submit, Approve, Publish, revision `v1` — all visible. Page status **Draft**.

## Why owners cannot manage storefront sections

1. **Dual builders** — Directory emphasizes “Form editor”; Homepage opens Form not Visual.  
2. **Draft ≠ live** — Unpublished pages leave storefront on **DesignView fallback**.  
3. **Approval workflow** — `require_approval_to_publish` default true (Submit → Approve → Publish).  
4. **RBAC** — Section CRUD needs `cms.manage`; publish needs `cms.publish`.  
5. **Reserved / transactional routes** — cart, checkout, account, auth, wishlist, shop core listing, etc. cannot become full CMS compositions.  
6. **Hardcoded DesignViews** — e.g. `/contact` always DesignView; several marketing routes not bridged.  
7. **Local-only edits** until Save draft — easy to lose work.  
8. **No seeded `home` CMS page** in current DB (only Help, Journal, About — 3 pages).  
9. **Publishable type gate** — unknown enabled types → 422.  
10. Completion of registries ≠ “shoppers see my edits tomorrow.”

## Publishable section types (aligned)

Admin `PUBLISHABLE_SECTION_TYPES` ↔ backend config ↔ storefront registry (32 types), including hero, editorial, commerce rails, AI CTAs, forms, flash/countdown, etc.

## Approved 18 storefront templates

| # | Template | CMS-editable? | Notes |
|---|----------|---------------|-------|
| 1 | Homepage `/` | Yes when published | Bridge + Design fallback; **no home page in current seed** |
| 2 | Shop `/shop` | Optional editorial only | Listing API-owned |
| 3 | Category / Brand PLP | Optional band | Listing API-owned |
| 4 | Product details | Optional below-fold | Price/stock/ATC locked |
| 5 | Cart | No | Transactional-locked |
| 6 | Checkout | No | Transactional-locked |
| 7 | Order success / track | No | Transactional-locked |
| 8 | AI assistant | Mostly locked | DesignView / session APIs |
| 9 | AI search | Banner at most | DesignView |
| 10 | Comparison | Limited | DesignView + matrix section type |
| 11 | Auth | No | Reserved |
| 12 | Account | No | Reserved |
| 13 | Wishlist | No | Reserved |
| 14 | Help Center | Yes when published | Visual builder verified (draft) |
| 15 | Corporate | Partial | RFQ app page; form section exists |
| 16 | Deals | Partial | DesignView + campaign APIs |
| 17 | Journal | Yes when published | Seeded page present |
| 18 | About / Contact / FAQ / Policies | Mixed | About bridged; Contact Design-locked |

**Preserve:** cart/checkout/orders/payments/inventory transactional logic outside CMS.
