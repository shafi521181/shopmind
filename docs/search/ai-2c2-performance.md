# AI-2C.2 suggestion performance

Measured inside `Ai2c2SearchSuggestionTest` on sqlite memory, not on the shared one-product MySQL catalog.

Dataset: 9 products (1 published saree, 2 drafts, 6 published shirts).

Uncontended run, 20 sequential `q=shirt` suggestion requests after one warm query-log request:

- p50 27.54 ms
- p95 40.03 ms
- errors 0
- SQL queries on the logged request: 8

A second run while storefront Vitest was also running recorded p50 173.51 ms and p95 311.71 ms. That figure is machine contention, not a second algorithm.

The storefront waits 300 ms and aborts the in-flight request when the query changes. A component test holds the first response and confirms it does not replace the later one.

These numbers do not say the endpoint is ready for a large catalog. Product retrieval still stops at the existing lexical candidate limit. The shared store has one published product.
