# AI-1C security

Customer text and product descriptions are untrusted.

## Controls

- System instructions are set on the server.
- Tools are allowlisted: `search_products` and `compare_products`.
- Arguments are typed, bounded, and rejected when they match injection patterns such as `DROP TABLE` or `UNION SELECT`.
- Product summaries are omitted from the model payload. Flagged titles are replaced.
- Product ids and `৳` amounts in the model reply must match the grounded cards. A mismatch replaces the reply with the catalog sentence.
- Session access still uses `AiSessionService::assertAccessible`.
- Digit runs of card or phone length are redacted before they are stored as the user message.
- Chat stays on `throttle:ai`. Message length stays at 4,000 characters.
- Provider errors do not include the API key. The key is not in the admin config payload.
- Streaming no longer forwards raw model tokens.

## What was tested

`AiLiveProviderTest` covers missing credentials, invalid credentials, injection text in a product summary, invented prices, invented product ids, invalid tool arguments, cross-customer chat, and the tool-loop cap. The existing ownership test in `AiCatalogGroundingTest` still covers guest, customer, and staff isolation.

The model cannot change a price, change stock, create an order, or run SQL through these tools. Those actions are not in the tool list.
