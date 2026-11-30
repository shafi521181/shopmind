# CRM-CAMP-1 — CRM Campaign Sending & Segmentation Completion

**Date:** 2026-11-23  
**Scope:** Feature #22 CRM Segmentation → first-party consent-aware email campaigns  
**Constraints:** No `.env` edits · No shared MySQL mutations · No real SMTP/SMS/WhatsApp · No deploy/commit  

---

## 1. Verdict

| Field | Value |
| --- | --- |
| Status | **PASS** (mocked delivery + focused tests) |
| Live mailbox / provider delivery | **UNVERIFIED / NOT RUN** |
| Public launch | **NOT READY** |

---

## 2. Reused / implemented

**Reused**

- `CustomerSegment` / members + `SegmentationService`
- `ConsentService` + `consent_records` (`marketing_email`)
- Staff RBAC `crm.view` / `crm.manage`
- Mock-default transport pattern (aligned with abandoned-cart mail)
- Campaign **attribution** analytics remain separate (`CampaignAnalyticsService` / promotions) — not mixed with delivery rows

**Implemented (CRM-CAMP-1)**

| Capability | Detail |
| --- | --- |
| Audience resolution | Segment members (or all customers) → consent + suppression + email/status filters |
| Preview | Eligible/excluded counts + exclusion reasons + transport mode |
| Consent | Checked at materialize **and** immediately before send; revoke → suppressed |
| Queue | `DeliverCrmCampaignRecipientJob` (unique + backoff); batch dispatch |
| Idempotency | Unique `(campaign, user)` + `idempotency_key`; `sent` never re-sent |
| Suppression | `crm_email_suppressions` (unsubscribed/bounced/invalid/manual) |
| States | draft → scheduled → sending → paused → completed/failed |
| Unsubscribe | Signed `GET /api/v1/crm/campaigns/unsubscribe` → consent revoke + suppression audit |
| Reporting | queued/sent/failed/suppressed from recipient rows; opens/clicks/revenue = **unavailable** |
| Admin | `/customers/campaigns` — draft, preview/readiness, activate/pause (manage) |

---

## 3. Files changed

**Backend:** migration `create_crm_campaign_tables`, models `CrmCampaign` / `CrmCampaignRecipient` / `CrmEmailSuppression`, services `CrmCampaignAudienceService` / `CrmCampaignService` / `CrmCampaignMailTransport`, job `DeliverCrmCampaignRecipientJob`, controllers + `routes/api.php`, `config/shopmind.php` (`crm.campaigns`), `CrmCampaignSendingTest.php`

**Admin:** `CrmCampaignsPage.tsx`, `crm.ts` client helpers, `CrmLayout` nav, routes

**Docs:** `docs/roadmap/crm-camp-1-final-report.md`

---

## 4. Tests

| Suite | Result | Exit |
| --- | --- | --- |
| `CrmCampaignSendingTest` | 5 passed (32 assertions) | **0** |

Coverage: RBAC; preview exclusions; activate → mock queue; consent revoke suppression; idempotent deliver; unsubscribe; schedule gate; report metric honesty.

---

## 5. Consent / suppression verification

- Preview excludes `no_consent`
- Activate after revoke → recipient `suppressed` (`consent_revoked` / `no_consent` path)
- Unsubscribe writes `consent_records` revoked + `crm_email_suppressions`
- Pending/queued sends re-check eligibility before transport

---

## 6. Mock vs live delivery

| Mode | When | Behavior |
| --- | --- | --- |
| **mock** (default) | `crm.campaigns.transport` ≠ smtp **or** live not authorized | Log-only accept; `transport_mode=mock`; no SMTP sockets |
| **smtp** | transport=smtp **and** `CRM_CAMPAIGN_LIVE_SENDS_AUTHORIZED` | Raw Mail:: — still **UNVERIFIED** mailbox proof |

No SMS/WhatsApp/social broadcast in this checkpoint.

---

## 7. Remaining blockers

1. Live SMTP mailbox acceptance  
2. Browser Admin campaign E2E  
3. Bounce webhook ingestion (suppression reason exists; provider feed absent)  
4. Meta/social live CRM (CRM-LIVE)  
5. Public launch infra / pay / ship still open  

Abandoned-cart + promotion attribution behavior unchanged.

---

## 8. Acceptance

| Criterion | Result |
| --- | --- |
| Recipients from eligible CRM records | PASS |
| Consent revocation blocks pending sends | PASS |
| No duplicate sends | PASS |
| No real email/SMS/WhatsApp | PASS (mock default) |
| Mocked delivery passes | PASS |
| Analytics does not invent opens/clicks/revenue | PASS |
| Customer/checkout flows unchanged | PASS |

**CRM-CAMP-1: PASS**  
**Public launch: NOT READY**
