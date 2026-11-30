# Checkpoint D Readiness

Checkpoint C delivered the management APIs, admin tooling, publishing/scheduler, media/nav/forms foundations, and **draft** About / Journal / Help CMS pages.

## Ready for Checkpoint D

1. **Section registry** — 31 typed sections with layout variants and data sources
2. **Public CMS APIs** — published pages only; device filtering hooks present
3. **Preview JSON** — staff token payload shaped for a future preview renderer
4. **Draft content** — `about`, `journal`, `help` (en) seeded as drafts with mapped sections
5. **Admin can author** — schema-driven section manager without storefront coupling

## Checkpoint D should implement

1. Storefront `PageRenderer` / section component map (Stitch-preserving)
2. Wire `/about`, `/journal`, `/help` to published CMS (fallback to current DesignViews while draft)
3. Respect `is_enabled`, visibility desktop/mobile, layout variants
4. HYBRID sections: fetch catalog/orders/articles by data_source — never invent prices/stock
5. Consume preview token endpoint in an authenticated preview route (optional staff-only storefront)
6. Do **not** auto-publish Checkpoint C drafts
7. Keep `/shop` and `/brands/[slug]` commerce-owned
8. Deduplicate AI mobile twin as already decided in Checkpoint A

## Explicitly out of D

- Visual canvas builder (E)
- Full nav/footer storefront swap from CMS menus (can start, but not required to finish C)
- Third-party page builders
