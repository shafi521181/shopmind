# Phase 24 — Admin commerce operations

Operational admin UI for catalog, inventory/procurement, and orders/fulfillment/returns against existing Laravel staff APIs.

## Modules

| Area | Routes | Permission |
|------|--------|------------|
| Catalog | `/commerce/catalog/*` | `catalog.manage` |
| Inventory | `/commerce/inventory/*` | `inventory.manage` (+ `inventory.approve` for adjustment approve/reject) |
| Orders | `/commerce/orders`, `/commerce/orders/:orderNumber` | `orders.manage` |

## Catalog

- Product directory with publish/archive/delete (confirm)
- Create wizard (basics → merchandising → initial SKU)
- Product editor (basics, variants/SKUs, media, status)
- Categories (+ specification templates), brands, attributes
- Media library (cross-product browse + upload)
- Bulk status jobs with idempotency key

## Inventory / warehouse / procurement

- Dashboard KPIs (warehouses, balances, alerts, open POs, replenishment)
- SKU stock views + reorder thresholds
- Warehouse directory + bin create
- Movements ledger, adjustments (+ approval), reservations, transfers
- Purchase orders, goods receiving, cycle counts, replenishment alerts

## Orders / fulfillment / returns / refunds

- Order directory (desktop table + mobile cards)
- Detail workspace: payment status, allocate → pick → pack → dispatch, exceptions, reverse allocation
- Cancel (confirm), return request → authorize → receive → inspect → restock/dispose → approve/execute refund
- Audit timeline from `statusHistories`

## Engineering notes

- Sidebar visibility is UX-only; mutations use Sanctum + staff RBAC middleware
- Destructive / status-transition actions use `ConfirmDialog`
- `409` responses surface as concurrency conflicts
- Money displayed via `formatMinor` / submitted as `*_amount_minor`
- `OrderResource` exposes `allocations` and `pick_tasks` when eager-loaded for staff show

## Manual verification

1. Staff login → Catalog → create draft → publish → add variant/media.
2. Inventory → create warehouse/bin → adjustment (approve if required) → PO → GRN.
3. Orders → open order → allocate → pick → pack → dispatch; exercise return/refund path with confirmations.
4. Attempt actions without permission → backend 403; UI `RequirePermission` gates modules.

## Out of scope

Phase 25+ (CRM, promotions, CMS, finance admin UIs, etc.).
