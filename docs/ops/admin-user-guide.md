# Admin User Guide (Staff Handoff)

## Access

1. Open `https://admin.example.com`.  
2. Sign in with staff credentials (Sanctum).  
3. MFA may be required depending on governance settings.  
4. Permissions are role-based — contact an Admin if a menu is missing (**missing UI ≠ grant access**).

## Typical workflows

### Catalog

- Create draft product → add active variant/SKU → publish via status change.  
- Upload images (JPEG/PNG/WebP ≤ 5MB).  
- Drafts are not public until published.

### Inventory

- Adjust stock with reason codes and idempotency where prompted.  
- Reservations occur at checkout — do not manually invent sellable qty.

### Orders & fulfillment

- View orders, allocate/pick/pack/dispatch per commerce ops screens.  
- Payment status updates come from webhooks/COD flows — do not invent “paid”.

### Returns & refunds

- Authorize → receive → inspect → refund decision.  
- Execute refund only through approved actions (audit logged).

### CRM / support

- Tickets and conversations; AI suggestions require approve/handoff rules.  
- Escalate AI sessions into human inbox when needed.

### B2B

- Companies, price lists, RFQs, quotations — Manager+ permissions typically required.

### AI control

- Usage, evaluations, sandbox flags — never paste production API keys into the UI.

### Finance / POS / analytics

- Settlement imports, reconciliation, POS registers — follow dual-control for money movements.

### Governance

- Staff invite/suspend, RBAC matrix, API credentials (secret shown **once**), webhooks, settings rollback, audit log.

## Safety rules for operators

1. Prefer sandbox payment/shipping labels until go-live is announced.  
2. Never share API credential secrets in chat.  
3. Record why for inventory and refund decisions.  
4. If the admin cannot load API data, check CORS/origin and staff role before “fixing” production env.
