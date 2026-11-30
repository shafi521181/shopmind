# Checkpoint G — Design Parity

## Method

1. Stitch HTML/PNG inventory vs `HomePageView` / CMS section components
2. Playwright `e2e/design-parity.spec.ts` — overflow checks + viewport screenshots at 360/390/768/1024/1280/1440 for `/`, `/about`, `/journal`, `/help`, `/shop`
3. No automated pixel-diff against Stitch PNGs (tooling captures evidence; human review required)

## Findings

| Severity | Finding | Action |
|----------|---------|--------|
| High | Stitch 01 teaser missing from Design fallback | Fixed — `HomePromoTeaser` mounted |
| High | CMS homepage draft absent | Fixed — `CmsHomepageSeeder` |
| Medium | Mega-menu absent despite nested CMS capability | Fixed — header/mobile nested menus |
| Medium | Journal article body still Design fixture when CMS article exists | Title/excerpt CMS banner added; body Design retained |
| Medium | Category/PDP no CMS editorial inject | Deferred — DOMAIN PLP/PDP preserved |
| Low | Promo trio CMS renderer is single banner, not asymmetric trio layout | Medium visual gap vs Stitch 06 |
| Low | Flash deals shows campaigns not product cards | Matches API reality; product flash grid needs campaign→SKU binding later |

## Claim

**Not pixel-perfect.** Overflow regression covered by Playwright; visual PNG comparison is evidence-based review, not automated equality.
