# Design Gaps, Architecture Assessment & Checkpoint A Plan

**Date:** 2026-11-17  
**Checkpoint:** A only — audit complete; **do not start Checkpoint B until approved.**

---

## 1. Executive verdict

ShopMind AI already has:

- Complete Stitch Design set (28 HTML + 28 PNG)
- Extensive storefront **Design parity** (`*DesignView` + fixtures) — visual, mostly hardcoded
- Laravel **Phase 20 CMS foundation** (pages, sections, articles, SEO redirects, draft→publish workflow)
- Admin **form-based** CMS under `/content/cms` (not a visual page builder)
- Authoritative commerce domains (catalog, cart, checkout, inventory, promotions, AI, etc.)

ShopMind AI does **not** yet have:

- Design-driven **dynamic** page rendering (`PageRenderer` / `SectionRegistry`)
- Visual admin page builder (DnD, live preview, section library)
- CMS media library / navigation manager / global sections
- Wired public CMS APIs into About/Journal/Help/Brand editorial pages
- Full revision snapshots that restore section rows
- Scheduled publish, secure draft preview tokens

**Critical principle (confirmed):** migrate editable DesignView copy into CMS; keep pricing, stock, payments, auth, and order state in domain services.

---

## 2. Existing backend assessment

### Strengths

- `CmsPage` / `CmsSection` / `CmsArticle` / `CmsRevision` / `SeoRedirect`
- Workflow: draft → submit → approve → publish; `cms.manage` / `cms.publish` permissions
- Section content strips inventory/payment override keys
- Locales `en` / `bn` columns + `translation_group`
- Feature test coverage in `CmsPromotionsRewardsTest`

### Gaps vs required CMS model

| Required concept | Status |
|------------------|--------|
| `cms_pages` + sections + revisions | Partial (exists) |
| Section schemas / templates / versioning | Missing |
| Global sections | Missing (`is_homepage` flag only) |
| Navigation menus/items | Missing |
| CMS media assets + usages | Missing |
| Publication schedules | Missing (publish = now) |
| Approval request queue entity | Partial (workflow fields only) |
| Form definitions / submissions | Missing (or elsewhere in CRM — not CMS forms) |
| Bulk section reorder API | Missing |
| Section delete / duplicate APIs | Missing |
| Secure draft preview | Missing |
| Rollback restores sections | Gap (page scalars only) |
| `cms.view` on read routes | Defined but unused on staff CMS routes |

---

## 3. Existing API assessment

Public CMS GETs exist but storefront only consumes homepage (and does not map sections to UI).

Staff APIs cover page/article workflow and section upsert — insufficient for visual builder (no reorder batch, preview, schedule, media, navigation).

Proposed contracts in the master brief should **extend** `/api/v1` + `/api/v1/staff/cms/*` naming already in use (avoid parallel `/admin/cms` unless intentionally aliasing).

---

## 4. Existing admin assessment

| Workspace (brief) | Admin today |
|-------------------|-------------|
| CMS Dashboard / All Pages | Page directory ◐ |
| Visual Page Builder | Form builder only — **no** DnD / live preview |
| Section Library / Global Sections | Missing |
| Navigation Manager | Missing |
| Media Library | Stub paths only |
| Homepage Manager | Exists (inspector) |
| Category/Brand landing managers | Missing |
| Product editorial manager | Missing |
| Blog manager | Articles page ◐ |
| SEO Manager | Redirects ◐ |
| Localization | Read inventory ◐ |
| Publishing calendar / Approval queue | Missing UX |
| Revision history | Basic rollback ◐ |
| CMS Analytics / Settings / Audit | Missing dedicated |

---

## 5. Existing storefront assessment

| Layer | Status |
|-------|--------|
| Design parity fixtures | Strong — most Stitch pages have DesignViews |
| Dynamic CMS rendering | **Absent** |
| `liveCmsPage` / articles clients | Implemented, **unused** |
| Homepage | Hybrid; CMS success path intentionally empties commerce collections |
| Account Design | Incomplete vs `12. My Accounts.html` |
| Transactional correctness | Prefer domain services over Design mock buttons |

---

## 6. Design gaps & ambiguities

1. **Hardcoded DesignViews** — all editable strings live in TS fixtures; admin cannot change live site.
2. **Remote AIDA images** — not in media library; production must host or proxy.
3. **Fabricated commerce facts** in Design copy (stock, VIP delivery times, warranty) — CMS may store marketing claims only if legal/ops approved; never as inventory truth.
4. **Account Design** incomplete vs functional account app.
5. **Password recovery** — no Stitch export; keep functional UI.
6. **Corporate vs Contact** — B2B cues overlap; clarify page ownership in B.
7. **Help “My Requests”** badge — needs support ticket DOMAIN data.
8. **Compare / wishlist CTAs** in Design often non-functional — wire to real services in page migration.
9. **BN localization** — columns exist; no translation workflow UI.
10. **Concurrent edit** — no optimistic locking UX yet.

---

## 7. Missing models / migrations (proposed for Checkpoint B)

Extend — do not recreate — Phase 20 tables:

| Proposed | Why |
|----------|-----|
| `cms_section_schemas` / templates | Registry versioning |
| `cms_global_sections` (+ page refs) | Header/footer/announcement reuse |
| `cms_navigation_menus` / `cms_navigation_items` | Nav manager |
| `cms_media_assets` / `cms_media_usages` | Media library |
| `cms_publication_schedules` | Scheduled publish |
| `cms_form_definitions` / `cms_form_submissions` | Contact/newsletter/RFQ presentation |
| Enhance `cms_revisions` | Full page+sections snapshot |
| Enhance sections | `is_enabled`, visibility JSON, layout_variant, schema_version, data_source JSON |

Exact names must match Laravel conventions after inspecting latest migrations in B.

---

## 8. Required section registry

See `page-section-inventory.md` proposed IDs. Minimum MVP registry for first dynamic pages:

1. `hero_slider` / `editorial_hero`
2. `rich_text` / `image_text_split`
3. `feature_grid` / `trust_strip` / `faq_accordion`
4. `product_rail` / `product_grid` / `category_grid` / `brand_grid`
5. `promo_banner` / `custom_cta` / `newsletter`
6. `blog_grid` / `ai_assistant_cta`

---

## 9. Required development changes (ordered)

### Checkpoint B — Schema & domain models
Migrations + Eloquent for extended CMS; schema registry PHP; seed homepage/about from Design fixtures as draft content.

### Checkpoint C — APIs & permissions
Reorder/duplicate/delete sections; preview tokens; schedule; media; navigation; granular permissions; policies; audit; tests.

### Checkpoint D — Next.js rendering
`PageRenderer` + allowlisted `SectionRegistry`; wire `/about`, `/journal`, `/help` first; validate schemas; cache + revalidate hooks.

### Checkpoint E — Admin visual builder
Three-panel UI; DnD; preview; unsaved warnings; conflict detection.

### Checkpoint F — Media, nav, SEO, i18n, publishing polish

### Checkpoint G — Page-by-page DesignView → CMS migration
Priority: About → Journal → Help/Policies → Homepage → Brands/Category landings → Deals editorial → remaining shells.

### Checkpoint H — Security, performance, QA, traceability matrix

---

## 10. Ordered implementation plan (approval gate)

| Step | Deliverable | Exit criteria |
|------|-------------|---------------|
| **A** (this) | Design docs under `docs/design/*` | Inventory complete; plan approved by you |
| **B** | DB + models | Migrations green; models/tests for new tables |
| **C** | Staff + public APIs | Feature tests for reorder/publish/preview isolation |
| **D** | Storefront renderer | About + Journal render from published CMS |
| **E** | Visual admin builder | Non-dev can reorder/hide/edit section without code |
| **F** | Media/nav/SEO/i18n | Global chrome manageable |
| **G** | Migrate Design pages | Traceability matrix rows green for CMS pages |
| **H** | Hardening | Security tests + cache invalidation verified |

### Suggested first migration slice after approval (still Checkpoint B start)

1. Extend section columns (`is_enabled`, visibility, schema_version, data_source).
2. Full revision snapshot including sections.
3. Seed `about` + `journal` pages from current Design fixture copy.
4. Do **not** yet build DnD UI (Checkpoint E).

---

## 11. Files created this checkpoint

| File | Purpose |
|------|---------|
| `docs/design/design-inventory.md` | Complete Design file inventory |
| `docs/design/page-section-inventory.md` | Sections + authority + registry |
| `docs/design/component-inventory.md` | Components vs code vs CMS need |
| `docs/design/design-to-code-mapping.md` | Traceability Design→route→API |
| `docs/design/design-gaps.md` | Gaps + assessment + plan (this file) |

Prior audit under `docs/design-audit/` remains historical; **prefer `docs/design/` for CMS program.**

---

## 12. Approval request

Please confirm:

1. Variant decisions (Catalogy≠Brand details; PDP B preferred; AI mobile dedupe).
2. First dynamic pages after B/C/D: **About → Journal → Help** (recommended).
3. Extend Phase 20 CMS (not replace with a third-party page builder).
4. Permission to begin **Checkpoint B** (schema only).

**Stopped at Checkpoint A. No Checkpoint B implementation started.**
