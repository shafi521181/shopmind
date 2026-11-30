# Checkpoint H — Performance

**Rule:** No CWV scores claimed without measurement in this session.

## Measured (production build route table)

Storefront `npx next build` (EXIT 0) First Load JS:

| Metric | Value |
|--------|-------|
| Shared JS | **103 kB** |
| Largest noted routes | `/products/[slug]` ~168 kB; `/categories/[slug]` ~182 kB; `/checkout` ~120 kB; home marketing ~112–131 kB |
| Admin Vite bundle | **661.86 kB** JS (gzip ~166 kB) — chunk >500 kB warning |

## Not measured this session

- Lighthouse LCP / CLS / INP
- Field RUM
- MySQL EXPLAIN pass
- Concurrent checkout load test

## Known optimizations already in tree

- Next image remotePatterns + SVG policy
- CMS revalidation invalidation path
- Hybrid fixture/live clients

## Targeted improvements in H

- Production build unblocked (favicon + checkout route group) — enables real perf measurement next.
- No speculative CWV claims.

## Recommendation

Before GO: run Lighthouse CI on `/`, `/shop`, PDP, `/checkout` against `next start` with warm cache; budget shared JS and admin code-split.
