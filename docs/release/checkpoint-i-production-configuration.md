# Checkpoint I — Production Configuration Checklist

**No secrets are written here. No fake credentials generated.**

| Dependency | Local status | Production readiness |
|------------|--------------|----------------------|
| Database (MySQL) | Connected (`/api/v1/ready` DB ok) | Configure prod DSN separately |
| Laravel `APP_KEY` / APP_URL | Present locally | Required |
| Sanctum / CORS origins | Configured for local SPA | Must allowlist prod storefront+admin origins |
| Payment SSLCommerz / bKash / webhook secrets | **Absent** in backend env key scan | **BLOCKED** |
| AI provider keys (server-side) | **Absent** on backend | **BLOCKED** for live AI |
| Storefront AI-related env names | Present (names only; not validated live) | Confirm server-side only secrets |
| CMS revalidate secret | Not found in env key names | **BLOCKED** until paired secrets set |
| Redis / queues / scheduler | Local may omit Redis | Required for prod workers (see `/infrastructure`) |
| Object storage / media | Local disk | Configure S3/MinIO for prod |
| SSL / domain | Local HTTP | Required |
| Email | Not verified in I | Required for auth mail |
| Monitoring / logging | Not verified in I | Required |
| Backup scripts | Documented examples | Operator must schedule |

## Rule

If real credentials are unavailable → mark production gate **BLOCKED**. Do not invent values. Do not commit `.env`.
