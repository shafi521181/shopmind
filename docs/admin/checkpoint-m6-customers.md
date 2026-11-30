# Checkpoint M6 — Customers

## Implemented & Verified

- **Directory (`CustomerDirectoryPage`):** M3 server-side pagination, search (`name`, `email`, `phone`, `display_name`), `status` (`active`/`suspended`) + `lifecycle_stage` + registration date filters, and authorized CSV export (`GET /staff/crm/customers/export`, audited).
- **Privacy & Masking (`AdminCustomerListResource`):** Removed raw `User` serialization from directory index; `CustomerCrmController` enforces `$user->isCustomer()` (`404` on staff IDs).
- **Customer 360° (`Customer360Page` + `Customer360Service`):**
  - Profile, tags, lifecycle stage update (`crm.manage`)
  - Account status toggle (`POST /staff/crm/customers/{user}/status` — `active`/`suspended`, invalidates sessions on suspend, audited)
  - Address CRUD (`POST/PATCH/DELETE /staff/crm/customers/{user}/addresses`)
  - Internal notes (`customer_notes` table + `POST /staff/crm/customers/{user}/notes`)
  - Validated consent dropdown matching `config('shopmind.crm.consent_purposes')`
  - Structured Orders (clickable links), Tickets, Conversations, and Segments panels (replaced raw JSON strings).
- **Segmentation (`SegmentationService`):** Supports both associative rules and UI rule arrays cleanly.
