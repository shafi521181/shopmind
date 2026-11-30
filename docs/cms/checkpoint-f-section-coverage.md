# Checkpoint F — Section Coverage

| Status | Count | Types |
|--------|-------|-------|
| Implemented + publishable | **30** | See allowlist |
| Deferred | **1** | `corporate_rfq_form` |

## Newly implemented in F

`category_grid`, `product_rail`, `product_grid`, `brand_grid`, `brand_spotlight`, `flash_deals`, `countdown_campaign`, `ai_assistant_cta`, `ai_recommendation`, `related_products`, `testimonials`, `announcement_bar`, `global_footer_cta`, `video_feature`, `comparison_matrix`

## Still deferred

| Type | Reason |
|------|--------|
| corporate_rfq_form | B2B RFQ flow not required for approved homepage; keep publish-blocked |

## Alignment sources

- Backend: `config/shopmind.php` → `cms.publishable_section_types`
- Storefront: `storefront/src/cms/section-registry.tsx`
- Admin: `admin/src/features/cms/builder/publishableSections.ts`
