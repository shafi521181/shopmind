# Checkpoint M2 — Responsive

## Targets

| Width | Expected |
|-------|----------|
| 1440 / 1280 | Full sidebar + dense tables |
| 1024 | Sidebar collapsible; tables scroll horizontally |
| 768 | Sidebar collapses by default; mobile drawer |
| 390 / 360 | Drawer nav; Products/Orders/Customers card lists |

## Implemented

- `UiContext` auto-collapses sidebar `<768`
- Mobile drawer with real nav links (not stub)
- Table `overflow-x-auto`; some columns `hidden lg:table-cell`
- Orders/Customers keep mobile card grids
- Dialogs/modals unchanged (viewport-safe existing)

## Verification

- Desktop browser automation at ~desktop width: shell + products OK
- Full device-lab pass for every breakpoint: **partial** (manual follow-up recommended at 390/360)

## Overflow

No intentional page-wide horizontal scroll on main canvas; tables may scroll internally.
