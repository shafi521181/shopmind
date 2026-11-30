# Finance & Analytics configuration (Phase 22)

## Environment

| Variable | Default | Meaning |
|----------|---------|---------|
| `FINANCE_TIMEZONE` | `Asia/Dhaka` | Reporting calendar |
| `FINANCE_REVENUE_BASIS` | `payment_captured` | Recognized revenue policy |
| `FINANCE_EXPORT_DISK` | `local` | Export storage disk |
| `ANALYTICS_TIMEZONE` | `Asia/Dhaka` | Analytics calendar |
| `ANALYTICS_ROLLUP_RETENTION_DAYS` | `730` | Guidance for rollup retention |

## Permissions

- View reports: `finance.view`
- Reconcile: `finance.reconcile`
- Manage credit notes / AR / chargebacks: `finance.manage`
- Approvals: `finance.approve`
- Period close: `finance.period_close`
- Exports: `finance.export`
- Analytics: `analytics.view` / `analytics.export`

## Masking

- Bank account numbers stored as `account_mask` only.
- Settlement/export payloads pass `PayloadSanitizer` (no PAN/CVV).
