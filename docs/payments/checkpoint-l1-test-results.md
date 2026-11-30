# Checkpoint L1 — Test Results

**Date:** 2026-11-17  
**Live provider sandbox accounts:** Not available → merchant E2E **BLOCKED**  
**Contract / mocked tests:** Executed with `Http::fake` (clearly identified)

## Adapter Feature tests

```text
php artisan test --filter=SslCommerzBkashAdapterTest
Tests: 5 passed (43 assertions)
EXIT 0
```

Coverage:

| Case | Type | Result |
|------|------|--------|
| SSLCommerz unavailable without credentials | Contract | PASS |
| SSLCommerz initiate + valid IPN capture + duplicate IPN | Mocked HTTP | PASS |
| SSLCommerz invalid verify_sign | Contract | PASS |
| SSLCommerz amount mismatch → no capture | Mocked HTTP | PASS |
| bKash initiate + execute webhook + admin visibility | Mocked HTTP | PASS |

## Regression

| Suite | Result |
|-------|--------|
| Commerce filter (`Phase28\|Checkout\|Cart\|Payment\|Order\|Phase29Security\|Ai`) | **69 passed** (includes L1 adapter tests) |
| CMS `--filter=Cms` | **28 passed** |
| Phase29 security | **6 passed** |

## Not executed

- Real SSLCommerz merchant sandbox browser checkout  
- Real bKash sandbox wallet PIN flow  
- Live production charges  

Do not treat mocked PASS as live sandbox certification.
