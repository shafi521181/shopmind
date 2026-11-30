# Integration dependencies

Audit date: 2026-11-20. Provider behavior was read from code. Credentials were not changed and live provider calls were not made.

## Payments

| Provider | Code | Ready when | Storefront |
|---|---|---|---|
| COD | `CodController` collect, deliver, remittance | No external API | Checkout service is still a fixture |
| SSLCommerz | `SslCommerzClient`, callback routes | Server env for store id and password. Sandbox flag on the provider | Not used while checkout returns `source: "fixture"` |
| bKash | `BkashClient`, callback route | Server env for app key and secret | Same |
| Webhook | `POST /api/v1/webhooks/payments/{provider}` | Signature checks live in the webhook controller; not re-tested this audit | — |

`payment_transactions` count during P1 was 0. Do not insert paid orders to prove this.

## Messaging

`ChannelProviderManager::liveOrUnavailable` accepts a readiness boolean and then discards it (`unset($ready)`). WhatsApp, Messenger, and Instagram always resolve to `UnavailableLiveChannelProvider`.

The file comment states real adapters ship only with official docs and credentials, and the code must not fake outbound sends.

| Channel | In `CrmChannel` | Config gate in code | Can send today |
|---|---|---|---|
| Website | Yes | Always the website provider | Yes, in-app |
| WhatsApp | Yes | enabled, access token, phone number id | No. Blocked in code |
| Messenger | Yes | enabled, page access token, app secret | No. Blocked in code |
| Instagram | Yes | enabled, access token | No. Blocked in code |
| Email | Yes, consent purpose only | No send adapter in this manager | Not a live inbox send |
| LinkedIn | No | — | Not started. No official customer-messaging adapter here |
| TikTok | No | — | Not started |

Marking these complete would be false. They are blocked until a real adapter exists and credentials are present. Readiness flags alone do not enable send.

## Search

`MeilisearchCatalogSearchIndex` calls HTTP when configured. Semantic search falls back to MySQL catalog queries. Meilisearch process health was not checked in this audit.

## AI

OpenAI Chat Completions when enabled and keyed. Otherwise sandbox. No Anthropic or Gemini client was found in the AI provider folder.

## Analytics tags

No GA4 or Meta CAPI client was found under `backend/app`.

## OTP

`TwilioOtpProvider` exists for auth OTP. It was not called.

## Cache, queue, jobs

P1 measured Redis as unavailable (no PHP redis extension, no predis, no redis-server). `CACHE_STORE`, `SESSION_DRIVER`, and `QUEUE_CONNECTION` were `database`. Abandoned-cart email, CAPI, and forecast jobs cannot be assumed to run.

## Currency

Operating currency in `config/shopmind.php` is BDT. Stored `currency_code` is not an FX engine.

## PWA

No web manifest or service worker reference in storefront TS/JSON.

## What blocks launch integrations

1. Storefront checkout must call the payment API before any provider can matter.
2. Messaging stays blocked until adapters replace `UnavailableLiveChannelProvider`.
3. GA4, CAPI, FX, PWA, and fraud have no implementation to configure.
