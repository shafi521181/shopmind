# Checkpoint F1.4: Responsive Behaviour

| Breakpoint | Navigation |
|---|---|
| 1024 px and wider (`lg`) | Inline sticky sidebar: 272 px expanded or 72 px collapsed. The top bar shows the collapse toggle; the drawer button is hidden. |
| 1280 px and wider (`xl`) | Adds the "Current section" trail in the top bar. |
| Narrower than 1024 px | No inline sidebar. The top bar's "Open navigation" button opens a modal drawer. The collapse toggle is hidden. |

The drawer:

- **Structure and size:** `role="dialog"`, `aria-modal="true"`, labelled "Navigation"; width `min(86vw, 272px)` with a dimmed overlay. It shows the same groups, search and RBAC filtering as the desktop sidebar, always expanded.
- **Opening:** focus moves to "Search menu…", the body scroll is locked and Tab and Shift+Tab are trapped inside.
- **Closing:**
  - Escape, the close button, the overlay, or choosing a destination (any PUSH/POP navigation) closes it and restores focus to the trigger.
  - Growing the viewport to 1024 px or wider closes it.
  - URL sync from tables (REPLACE navigation) doesn't close it.

The earlier forced-collapse effect below 768 px was removed. The drawer handles small screens, and the desktop collapsed preference is no longer overwritten.

## Browser measurements

These ran on 2026-11-19 at `http://127.0.0.1:5174`, signed in as `admin@shopmind.local`, using CDP `Emulation.setDeviceMetricsOverride`.

| Width | Sidebar | Drawer | Trail | Horizontal overflow | Result |
|---|---|---|---|---|---|
| 1920 | inline, 272 px | button hidden | shown | none | Pass |
| 1440 | inline, 272 px; collapsed 72 px after a reload | button hidden | shown | none | Pass |
| 1280 | inline, 272 px | button hidden | shown | none | Pass |
| 1024 | inline, 272 px; "Collapse sidebar" visible | button hidden; an open drawer closed automatically on resize | hidden | none | Pass |
| 768 | hidden | 272 px dialog, overlay, focus on search, body locked; closes on Escape, overlay and navigation | hidden | none | Pass, after fix 1 below |
| 390 | hidden | 272 px dialog, same checks | hidden | none | Pass |
| 360 | hidden | 272 px dialog (left 0, no internal overflow), Tab and Shift+Tab wrap; closes on Escape, overlay and navigation | hidden | none | Pass, after fix 2 below |

## Defects found and fixed during responsive QA

1. **Collapse toggle visible at 768 px.** The `IconButton` base class `inline-flex` overrode `hidden`. The fix uses `max-lg:hidden`, re-checked at 768 px (hidden) and 1024 px (visible).
2. **First drawer tap at 360 px didn't open it on `/commerce/orders`.** The orders table syncs its filters into the URL with a REPLACE navigation right after load, and the "close on location change" effect closed the just-opened drawer. The drawer now closes only on PUSH/POP navigations.
   - Re-verified after a full reload: first tap opens, no console errors.
   - Regression test: "keeps the drawer open while a page syncs its URL with a replace navigation" in `Sidebar.test.tsx`.

A visual check at 360 px showed the drawer over a dimmed page, with the active "Orders & Fulfillment" group open and "All Orders" highlighted.
