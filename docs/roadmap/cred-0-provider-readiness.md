# CRED-0 — External Provider & Credential Readiness Board

**Date:** 2026-11-22  
**Mode:** READ-ONLY (no `.env` reads of secrets, no live API calls, no DB/deploy/commit)  
**Sources:** ROADMAP-0, PAY-FINAL, SHIP-FINAL, PAY-1B, integration-dependencies, `.env.example`, `config/shopmind.php`, CRM config docs  
**Public launch:** **NOT READY**

Secret **names** only below. Values never recorded.

---

## 1. ROADMAP-0 omnichannel count reconciliation

ROADMAP-0 §2 table lists **10** capabilities; the subsection heading incorrectly says “(9 rows above)” while the status matrix shows PARTIAL **5** / MISSING **2** / BLOCKED **3** (5+2+3=**10**).

**Evidence unchanged — labels unchanged. Corrected framing:**

| Status | Count | Capabilities |
| --- | ---: | --- |
| PARTIAL | **5** | Website inbox; AI automatic; AI approval required; AI human only; Provider capability / permission verification |
| BLOCKED | **3** | Facebook Messenger; Instagram; WhatsApp |
| MISSING | **2** | LinkedIn; TikTok |
| **Total** | **10** | Heading “9” was the inconsistency; matrix arithmetic already matched the table |

**Post-ROADMAP-0 note:** WISH-1 completed wishlist API (cart/wishlist PARTIAL gap reduced; not a credential item).

---

## 2. Provider readiness board

Legend — **Impl:** code readiness · **Verify:** mocked / sandbox / live · **Gap class:** credentials | missing code | provider restriction | infra

### Payments

| Provider | Features | Env / config names (no values) | Official docs (verified in-repo) | Impl | Verify | Approval | Role | Next action / evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **SSLCommerz** | #5 Checkout; finance | `SSLCOMMERZ_ENABLED`, `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWORD`, `SSLCOMMERZ_SANDBOX`, `SSLCOMMERZ_WEBHOOK_SECRET`, `SSLCOMMERZ_TIMEOUT`; public `APP_URL` IPN/callback paths | PAY-1B cites EasyCheckout v4 hosts + IPN validate | Adapter **READY** | Mocked **PASS**; real sandbox **BLOCKED**; live **BLOCKED** | Merchant sandbox account + panel IPN URLs | Finance / DevOps | Obtain sandbox store id/password; register IPN + success/fail/cancel; run PAY-LIVE-1 |
| **bKash** | #5 Checkout | `BKASH_ENABLED`, `BKASH_APP_KEY`, `BKASH_APP_SECRET`, `BKASH_USERNAME`, `BKASH_PASSWORD`, `BKASH_SANDBOX`, `BKASH_BASE_URL`, `BKASH_WEBHOOK_SECRET`, `BKASH_TIMEOUT` | Tokenized Checkout paths in PAY-1B; **create `mode` UNVERIFIED** (0001 vs docs 0011) | Adapter **READY** | Mocked **PASS**; real sandbox **BLOCKED** | Merchant + **mode confirmation** | Finance / DevOps | Same as SSL + written mode confirmation before PAY-LIVE-1 |
| Platform sandbox pay | #5 | `PAYMENT_PROVIDER=sandbox`, `PAYMENT_SANDBOX_WEBHOOK_SECRET` | Internal | **READY** | Mocked/isolated **PASS** | None | Eng | Keep default until live go |
| COD | #5, #7 | `COD_ENABLED`, `COD_MAX_AMOUNT_MINOR` | Internal | **READY** | PASS (COM/PAY) | None | Ops | Continue without gateways |

### Shipping / courier

| Provider | Features | Env names | Docs | Impl | Verify | Approval | Role | Next |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Pathao** | #7, #9 | `PATHAO_ENABLED`, `PATHAO_SANDBOX`, `PATHAO_CLIENT_ID`, `PATHAO_CLIENT_SECRET`, `PATHAO_USERNAME`, `PATHAO_PASSWORD`, `PATHAO_STORE_ID`, city/zone/sender fields, `PATHAO_WEBHOOK_SECRET` | SHIP reports / ship-0 | Adapter **READY** (gated) | Mocked **PASS**; live **BLOCKED** | Courier sandbox + webhook URL | Ops / DevOps | One courier sandbox; SHIP-LIVE-1 |
| **Steadfast** | #7, #9 | `STEADFAST_ENABLED`, `STEADFAST_SANDBOX`, `STEADFAST_API_KEY`, `STEADFAST_SECRET_KEY`, `STEADFAST_BASE_URL`, `STEADFAST_WEBHOOK_TOKEN`, `STEADFAST_WEBHOOK_REQUIRE_SIGNATURE` | SHIP reports | Adapter **READY** (gated) | Mocked **PASS**; live **BLOCKED** | Courier sandbox | Ops / DevOps | Same |
| Shipping sandbox | #9 | Default sandbox provider | Internal | **READY** | PASS | None | Eng | Zones/settings OK without live courier |

### AI / search

| Provider | Features | Env names | Docs | Impl | Verify | Approval | Role | Next |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **OpenAI** | #10, #12, inbox AI | `AI_PROVIDER`, `OPENAI_ENABLED`, `OPENAI_API_KEY`, `OPENAI_ORGANIZATION`, `OPENAI_MODEL`, `OPENAI_BASE_URL`, timeouts/retries, `AI_LIVE_CALLS_AUTHORIZED` | Phase 19 / AI audits | Client **READY**; sandbox default | Sandbox **PASS**; live **BLOCKED**/UNVERIFIED | Key + written live-call auth | AI / Eng | AI-LIVE-1 with flag + usage rows |
| **Meilisearch** | #11 (lexical boost); SEARCH-SEM-1 | `MEILISEARCH_ENABLED`, `MEILISEARCH_HOST`, `MEILISEARCH_KEY`, index/timeout | `shopmind.ai.meilisearch`; AI-2C.3: semantic **not implemented** | Index client **PARTIAL**; `semantic_enabled=false` | Process health **UNVERIFIED** | Host + key (optional) | Eng | Optional infra; SEARCH-SEM-1 needs **embeddings** too |
| **Embedding / visual** | #11 semantic, #18 visual | *None in `.env.example`* | Config note: no local embedding model | **MISSING code** | — | Provider selection | AI | Choose vendor before ADV-AI / SEARCH-SEM |
| AI sandbox | #10, #19 | `AI_PROVIDER=sandbox` | Internal | **READY** | PASS | None | Eng | Safe default |

### Omnichannel social

| Provider | Features | Env names | Docs | Impl | Verify | Approval | Role | Next |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Website chat** | Inbox | `WEBSITE_CHAT_WEBHOOK_SECRET`, `CRM_DEFAULT_AI_MODE` | `crm-omnichannel-configuration.md` | **READY** (first-party) | Partial (tests) | None | Eng | CMS/CRM polish without Meta |
| **WhatsApp** | Inbox | `WHATSAPP_ENABLED`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_WEBHOOK_SECRET` | CRM docs; manager returns unavailable | **MISSING live adapter** (+ credentials) | Blocked in code | Meta Business + Cloud API | CRM / Eng | Adapter **then** credentials (CRM-LIVE-1) |
| **Messenger** | Inbox | `MESSENGER_ENABLED`, `MESSENGER_PAGE_ACCESS_TOKEN`, `MESSENGER_APP_SECRET`, `MESSENGER_WEBHOOK_SECRET` | Same | **MISSING live adapter** | Blocked | Meta app review | CRM / Eng | Same |
| **Instagram** | Inbox | `INSTAGRAM_ENABLED`, `INSTAGRAM_ACCESS_TOKEN`, `INSTAGRAM_WEBHOOK_SECRET` | Same | **MISSING live adapter** | Blocked | Meta | CRM / Eng | Same |
| **LinkedIn** | Inbox | — | Not in `CrmChannel` | **MISSING** (capability + code) | — | Official messaging API feasibility | Product | Defer — provider restriction |
| **TikTok** | Inbox | — | Not in enum | **MISSING** | — | Official API | Product | Defer |

`ChannelProviderManager::liveOrUnavailable` discards readiness and always returns `UnavailableLiveChannelProvider` for WA/IG/Messenger — **missing code**, not credentials-only.

### Analytics / messaging infra

| Provider | Features | Env names | Impl | Verify | Gap | Role | Next |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **GA4** | #14 | *No server client / env in example* | **MISSING code** | — | Credentials useless until MEAS-1 | Marketing / Eng | Spec + Measurement Protocol |
| **Meta CAPI** | #14 | *None* | **MISSING code** | — | Same | Marketing / Eng | Spec + CAPI + consent |
| **SMTP mail** | #20 abandon, notifications | `MAIL_MAILER`, `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM_*` | Laravel mail **READY**; default `log` | Delivery **UNVERIFIED** | Credentials / ops | DevOps | SMTP for ABANDON-1 |
| **Twilio SMS/OTP** | Auth OTP; SMS notify | `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER` | OTP provider exists | Live **UNVERIFIED** | Credentials | DevOps | Optional |
| **FX rate source** | #28 | *None* | **MISSING code** | — | Provider + code | Finance / Eng | FX-1 after vendor pick |

### Production infrastructure

| Dependency | Features | Env / config names | Impl | Verify | Gap | Role | Next |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Public HTTPS `APP_URL`** | Payments IPN, courier webhooks, CMS revalidate | `APP_URL`, `FRONTEND_URL`, TLS certs | Local HTTP typical | Prod **BLOCKED** | Ops / certs | DevOps | Public API origin before PAY/SHIP live |
| **Object storage** | Media, CMS | `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_DEFAULT_REGION`, `AWS_BUCKET`, `AWS_ENDPOINT`, `AWS_USE_PATH_STYLE_ENDPOINT` | Disk/S3 templates | Prod **BLOCKED** | Credentials | DevOps | Checkpoint K |
| **Redis** | Queue/cache/session; abandon/CAPI jobs | `REDIS_CLIENT`, `REDIS_HOST`, `REDIS_PASSWORD`, `REDIS_PORT`; `QUEUE_CONNECTION` / cache drivers | Supported; often **database** queue locally | Prod **UNVERIFIED** | Infra | DevOps | Redis before heavy jobs |
| **CMS revalidate pair** | #1 Homepage/CMS | `CMS_REVALIDATE_SECRET`, `CMS_STOREFRONT_REVALIDATE_URL` | Code ready | Pair often unset → 503 | Secrets pair | Eng / DevOps | Set paired secrets non-prod first |

---

## 3. Gap class summary

| Class | Examples |
| --- | --- |
| **Missing credentials** (code ready) | SSLCommerz, bKash, Pathao, Steadfast, OpenAI key, SMTP, Twilio, AWS, Redis host |
| **Missing code** (creds alone insufficient) | GA4/CAPI, FX, PWA, fraud/forecast/visual/review-summary, LinkedIn/TikTok, **live** WA/Messenger/Instagram adapters, true semantic embeddings |
| **Provider restriction** | LinkedIn/TikTok official messaging; bKash `mode` needs merchant confirmation |
| **Infra / ops** | Public HTTPS, object storage, Redis, CMS secret pairing |

---

## 4. Checkpoints that can proceed **without** new external credentials

| Checkpoint | Why |
| --- | --- |
| **WISH-1** | Done (CRED-0 note) |
| **CMS-SF-1** | Fixture-free homepage/journal using existing CMS APIs |
| **LOY-1** | Storefront loyalty/referral on existing APIs |
| **B2B-SF-1** | Remove corporate fixtures |
| **PWA-1** | Manifest/SW — no third-party account |
| **POS-DEV-1** | Device lab (internal) |
| Website CRM / AI modes polish | First-party channel + sandbox AI |
| Lexical search hardening | No Meilisearch required |
| Admin/settings, COD, sandbox pay/ship | Already evidenced |

**Must wait on credentials (and often adapters):** PAY-LIVE-1, SHIP-LIVE-1, AI-LIVE-1, CRM-LIVE-1, MEAS-1, ABANDON-1 (mail), FX-1, SEARCH-SEM-1 / ADV-AI-1 (vendor + models).

---

## 5. Dependency-aware implementation order

1. **CRED-0** (this board) — owners assign approvals.  
2. **Build-without-creds track:** CMS-SF-1 → LOY-1 → B2B-SF-1 → PWA-1 (parallel as capacity allows).  
3. **When sandbox payment creds + HTTPS exist:** PAY-LIVE-1 (keep `*_SANDBOX=true`).  
4. **When one courier sandbox exists:** SHIP-LIVE-1.  
5. **When OpenAI key + `AI_LIVE_CALLS_AUTHORIZED`:** AI-LIVE-1.  
6. **MEAS-1 code first**, then GA4/CAPI tokens.  
7. **CRM-LIVE-1:** implement one real adapter **before** treating Meta tokens as unblocking.  
8. **ABANDON-1** after SMTP (+ prefer Redis queue).  
9. **SEARCH-SEM-1 / ADV-AI / FX** only after vendor selection.  
10. **REL-FINAL** only when roadmap + live blockers cleared or formally waived.

**Recommended next checkpoint:** **CMS-SF-1** (buildable now) while Finance/DevOps execute the credential board for PAY-LIVE-1 / SHIP-LIVE-1.

---

## 6. Acceptance evidence for CRED-0

| Criterion | Result |
| --- | --- |
| Inventory of payment, courier, AI, search, social, GA4/CAPI, mail, FX, HTTPS/storage/Redis | **PASS** (this doc) |
| Credential **names** only; no secret values | **PASS** |
| Mocked vs live distinction from PAY/SHIP/AI reports | **PASS** |
| Omnichannel count reconciled | **PASS** (10 capabilities; PARTIAL 5 / MISSING 2 / BLOCKED 3; heading “9” corrected) |
| Buildable-without-creds list | **PASS** |

---

## STOP

CRED-0 complete. Read-only. **Public launch: NOT READY.**
