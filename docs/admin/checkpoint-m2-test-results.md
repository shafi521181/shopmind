# Checkpoint M2 — Test Results

## Commands

```bash
cd admin
npm test
npm run build
```

## Unit tests

| Result | Detail |
|--------|--------|
| **PASS** | 19 files, **23 tests** passed |
| Includes | Button, DataTable, BulkActionBar (new), ProductDirectory, CustomerDirectory, StatusBadge, navigation, CMS builder, finance/AI/POS smoke |

## TypeScript + production build

| Result | Detail |
|--------|--------|
| **PASS** | `tsc -b && vite build` |
| Output | `dist/assets/index-*.js` **681.59 kB** (gzip **171.09 kB**) |
| CSS | **41.11 kB** (gzip **8.45 kB**) |
| Warning | Chunk >500 kB (pre-existing route graph; no new heavy deps). Ineffective dynamic import on `governance.ts` (pre-existing). |

## Browser verification (Demo Admin)

| Screen | Result |
|--------|--------|
| Dashboard `/` | PASS — KPIs, empty order honesty, collapsible groups |
| Products | PASS — KPIs, tabs, selection, ActionMenu, floating bulk bar |
| Orders / Customers | Code + prior session; list UIs applied (orders seed empty) |

Screenshots (Cursor temp): `page-2026-11-17T18-40-24-795Z.png` (dashboard), `page-2026-11-17T18-40-55-417Z.png` (products).

## Visual parity claim

**Not claimed as pixel-perfect** vs Biosynthesia/Bloom. Direction aligned: purple primary, sidebar, KPI cards, bulk bar, status pills.
