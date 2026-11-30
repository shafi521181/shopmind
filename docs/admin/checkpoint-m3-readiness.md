# Checkpoint M3 Readiness

**M2 status:** Complete (design system + shell + reference list pages)  
**Gate:** Do **not** start M3 without explicit approval.

## What M2 finished

- Design tokens + Manrope/Bangla fonts
- Premium shell (sidebar groups, mobile drawer, icons)
- Shared component library surface
- Dashboard visual redesign with truthful APIs
- Products / Orders / Customers visual table system (client pagination still)
- Floating bulk action bar styling + selection

## What M3 must own

1. **Server-side pagination / sort / filter** wired through DataTable  
2. Slim list DTOs (stop over-fetching variants/sections)  
3. Staff list p95 latency improvements (measured in M1)  
4. Summary/KPI endpoints (stop counting loaded pages)  
5. SPA navigation lag investigation  
6. Remove “(client page · M3…)” pagination disclaimer once server paging ships

## Do not regress

- RBAC backend authority
- Honest empty/unavailable states
- No invented metrics
- Transactional CMS locks
- Existing mutation APIs

## Suggested first M3 slice

Products + Orders + Customers list contracts → then CMS page directory → then inventory lists.
