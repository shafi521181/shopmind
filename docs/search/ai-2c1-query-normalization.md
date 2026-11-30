# AI-2C.1 query normalization

The storefront does not normalize queries. `parseListingQuery` trims. The backend reuses AI-2B.

`preparePublicSearch` calls `IntentExtractionService::parse`, which is the existing `extract` rules without the `AiSearchIntent` insert. Normalization, synonyms, Banglish terms, bounded typos, and spec-token masking stay in the AI-2B classes:

- `SearchTextNormalizer`
- `SearchSynonymDictionary`
- `SearchTypoCorrector`
- `IntentExtractionService`

Supported examples that already resolve in that pipeline, and that the catalog path now uses:

- case folding (`Saree` / `saree`)
- `sari`, `শাড়ি`, and `শাড়ি` map to `saree`
- Bangla digits and `৳` / `টাকা` / `টাকার` price stripping
- `সবুজ` → `green`
- `takar` / `moddhe` price phrasing

Spec tokens stay protected by the AI-2B masker: `12.8V`, `100Ah`, `51.2V`, `128GB`. `12.8V` is not rewritten to `128V`. `100Ah` is not treated as `100Wh`. This checkpoint did not change that masker.

## What this checkpoint verified

Shared catalog, live API and storefront:

- `saree`, `শাড়ি`, `aarong`, and `green saree` return the published saree.
- `under 2200` returns no product. The green default price is ৳2,250.
- `under 2500` returns the saree.

Isolated fixture:

- `শাড়ি` returns both published sarees, not the draft.
- `green saree` excludes the red silk saree.
- `under 1000` keeps every card at or below 100000 minor units.

Semantic embeddings are not available. `semantic_available` remains false. Synonym and typo hits are lexical, not vector similarity.
