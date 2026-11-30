# AI-1A security

| Control | Result |
| --- | --- |
| Prompt injection | PASS. Existing patterns plus `DROP/TRUNCATE/DELETE TABLE` and `UNION SELECT`. Chat flagged the drop-table message and still returned a normal catalog response |
| Product descriptions | Not concatenated into SQL. Keyword filters are bound `LIKE` parameters |
| Session ownership | PASS in PHPUnit. Cross-customer and staff-on-customer return 403 `ai_session_forbidden` |
| Staff owner | PASS. Staff `user_id` on a new AI session is null |
| Input length | PASS. 4001 characters is 422 |
| Rate limit | PASS. The third session in a test with the limit set to 2 returned 429. Live follow-up searches also returned 429 after the acceptance burst |
| Output prices | PASS. Card price equals `default_price_amount_minor` in PHPUnit, and live product 17 returned 199000, the same as the catalog detail |
| Retrieval bound | PASS. Limit is clamped to 1–20 and the service asks for at most 8 |
| Writes | PASS in the guest chat test. `orders`, `inventory_balances`, and `products` counts were unchanged. AI message and intent rows are the intended writes |
| Secrets | OpenAI errors no longer echo the exception text. The key is read only from server config |
| Tool boundary | Chat still sets `place_order` and `initiate_payment` forbidden. No order, price, or reservation method was added |

Catalog retrieval stays on the public query builder. User text is not executed as SQL.

The guest token is a bearer secret. Anyone who has it can continue that guest session until it expires. That matches the previous token design; customers still cannot adopt it.
