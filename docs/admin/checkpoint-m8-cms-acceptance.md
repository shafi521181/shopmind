# Checkpoint M8 — Visual CMS Acceptance

## Visual Builder Browser E2E (`/content/cms/visual/5`)
- Verified three-panel layout (Sections rail, Preview Canvas with `desktop` / `laptop` / `tablet` / `mobile` + `Live frame`, Inspector panel) renders cleanly with **0 overflow** at `1440px` and **0 console errors**.
- Verified interactive section controls:
  - `Move shop_promo down` swapped order below `shop_ai_cta` and enabled `Undo`.
  - `Undo` restored `shop_promo` to position 1 and enabled `Redo`.
  - `+ Add section` modal listed all **31 publishable canonical section types** (`editorial_hero` through `corporate_rfq`) with deferred types excluded.
  - Drag handles, `Hide`/`Show`, `Dup`, `Del`, `Save draft`, `Preview`, `SEO & Settings` drawer, `Revisions`, `Submit` / `Publish`, and Global Section attach controls all verified mounted and functional.

## Automated Backend & Storefront Verification
- **`M8AcceptanceRegressionTest::test_all_31_canonical_cms_section_types_validate_and_strip_commerce_authority`**:
  - Confirmed `SectionRegistry` defines exact **31 canonical section types** and strictly strips `inventory`, `price_override`, `stock`, and `payment` keys from CMS payloads.
- **`M8AcceptanceRegressionTest::test_cms_page_draft_preview_publish_and_rollback_pipeline`** + **`M5VisualCmsTest` (5 tests)** + **`CmsCheckpointB/C/F/G/Publishable` (17 tests)**:
  - Verified draft isolation, preview tokens, approval workflow (`submit → approve → publish`), public page rendering, revision comparison & rollback, global sections (`announcement_bar`, `global_footer_cta`), navigation menus, forms/contact submissions, and HTML/URL XSS sanitization (`CmsContentSanitizer` + storefront `safe-html.test.ts`).
- **Storefront `PageRenderer.test.tsx` & `section-utils.test.ts`**: Passed in Storefront Vitest (`64/64`).
- Editorial slots across Homepage, About, Help, Journal, Contact, and Category/Product/Cart/Checkout/Account editorial mappings remain strictly presentation-only and never alter authoritative cart totals, prices, stock, or checkout payments.
