# AI-1A API tests

## PHPUnit

`php artisan test tests/Feature/Api/V1/Ai`

12 passed, including the 8 existing intelligence tests and 4 new ones in `AiCatalogGroundingTest`.

Covered: session create, customer ownership, cross-customer 403, staff cannot own or read a customer session, published-only prices, category, brand, budget, Bangla budget, price range, variant size and color, stock status, sale compare-at, empty search, injection flag, message length, rate limit, sandbox label versus catalog sentence, and unchanged order, balance, and product counts.

## Full suite

`php artisan test` after these changes: 221 tests, 2320 assertions, 0 failures, 0 skipped, 16.53s. Log: `backend/storage/logs/ai1a-phpunit.xml`.

## Live API on port 8001

| Call | Result |
| --- | --- |
| Catalog detail `f1-1-qa-linen-shirt` | PASS. id 17, price 199000, availability `in_stock`, variant 17 sku `QA-LINEN-BLACK-S` |
| `POST /ai/sessions` | PASS. 201, provider `sandbox`, `is_sandbox` true |
| Chat “Show me shirts under 5000 taka” | PASS. 200, `live_model_called` false, `provider_mode` sandbox, one product, id 17, price 199000, variant 17 |
| Search `zzzznotaproduct999` | PASS. 200, `products` empty |
| Search “Black shirt size S” after the burst | NOT TESTED. HTTP 429 from `throttle:ai` |
| Staff and second-customer cookies on the live API | NOT TESTED. Covered in PHPUnit |

No paid model call was made.
