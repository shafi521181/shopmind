# AI-FRAUD-1 — Explainable Order Fraud Risk Scoring

**Date:** 2026-11-23  
**Mode:** Deterministic local rules only (no live AI, no `.env` edits, no auto-reject/blacklist, no deploy/commit)  
**Public launch:** **NOT READY**

---

## Verdict: **PASS**

Orders receive a reproducible 0–100 advisory risk score with reason codes, ruleset version, and assessment timestamp. Staff can triage via Admin Order Risk panel. Payment authorization, stock reservation, and order totals are unchanged. Model accuracy and real-world fraud detection remain **UNVERIFIED**.

---

## Audit (reuse)

| Layer | Finding |
| --- | --- |
| Checkout / orders | Existing `Order` lifecycle + staff order APIs under `orders.manage` |
| Payments / COD | `PaymentAttempt` failed status reused as a signal; no payment mutation |
| Prior fraud engine | **MISSING** (ROADMAP-0 #29) — no score, bands, or review queue |
| Audit | Reused `AuditLogger` for assess + review events |

---

## Implemented

1. **Deterministic scorer** (`OrderFraudRiskScorer`) — hashed identity; signals: failed payments 24h, order velocity 1h, duplicate checkout 15m, unusual value vs median/absolute, COD high value, new-account high value, missing/reused shipping phone. No protected attributes; no client-supplied scores.
2. **Configurable weights / bands** — `config/shopmind.php` → `ai.fraud` (ruleset `ai-fraud-1.0`; low &lt;30, medium ≥30, high ≥60).
3. **Persistence** — `order_fraud_assessments`: score, band, reasons, signal_snapshot, ruleset_version, source_content_hash, assessed_at, review_status, advisory_only.
4. **Lifecycle hook** — `Order::created` → `AssessOrderFraudRisk` (queue); service idempotent on content hash; `auto_action` always `none`.
5. **Staff API** — `GET/POST/PATCH …/fraud-risk*`; `score`/`band`/`risk_score` prohibited on review.
6. **Admin panel** — `OrderRiskPanel` on order detail (permission-gated); manual review none|open|cleared|confirmed_risk.
7. **Controls** — queue rate limit + lock; audit logging; `pruneExpiredAssessments` (default 180 days); safe missing-signal handling.

---

## False-positive risk & monitoring (required)

| Topic | Guidance |
| --- | --- |
| False positives | High-value legitimate COD, shared family phones, burst gift orders, and new accounts can elevate scores. **Never** reject/cancel/blacklist solely from score. |
| Monitoring | Track band distribution, `% open reviews cleared`, reassessment rate, prune volume; alert if high-band share spikes without ops capacity. |
| Future model validation | Hold-out labeled fraud/non-fraud set; precision/recall vs rules baseline; calibration; human review agreement. Until then accuracy = **UNVERIFIED**. |

---

## Files (primary)

**Backend:** migration `order_fraud_assessments`; `OrderFraudAssessment`; `Services/Ai/Fraud/*`; `AssessOrderFraudRisk`; `AdminOrderFraudRiskController`; `Order::fraudAssessment`; `AppServiceProvider` hook; `shopmind.ai.fraud`; routes under `staff/orders`; `AiFraud1OrderRiskTest`

**Admin:** `OrderRiskPanel`; `orders.ts` fraud helpers; `OrderDetailPage` integration

**Docs:** `docs/roadmap/ai-fraud-1-final-report.md`

---

## Tests

| Suite | Result | Exit |
| --- | --- | --- |
| `AiFraud1OrderRiskTest` (9) | **47 assertions passed** | **0** |

Full regression / browser E2E: **not run**.

---

## Security / commerce verification

| Check | Result |
| --- | --- |
| No live AI / HTTP outbound in tests | PASS |
| Client-supplied score rejected | PASS |
| Staff-only (`orders.manage`); customer 403 | PASS |
| Assessment does not change status/payment/total | PASS |
| Identity isolation (no cross-user velocity leak) | PASS |
| Idempotent duplicate assess | PASS |
| Auto-action always `none` | PASS |
| Accuracy claim | **UNVERIFIED** |

---

## Remaining blockers (public launch)

- No production fraud labels / model validation
- Queue worker must run for async assessment after place-order
- Scheduled prune not wired to scheduler yet (method exists)
- Ops playbook for high-band triage still needed
- Shared MySQL / live payment fraud feeds not integrated (by design for this checkpoint)

**Public launch: NOT READY**
