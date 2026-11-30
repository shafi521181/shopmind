# AI-2B architecture audit

Starting point is the accepted AI-2A MySQL document index.

| Capability | Before AI-2B | After AI-2B |
| --- | --- | --- |
| Lexical phrase match | IMPLEMENTED | Kept |
| Catalog publication recheck | IMPLEMENTED | Kept |
| Price, brand, category, variant filters | IMPLEMENTED | Kept |
| Bangla digits and `শাড়ি` | IMPLEMENTED | Extended |
| Synonym groups | MISSING | IMPLEMENTED, exact groups only |
| Typo tolerance | MISSING | IMPLEMENTED, bounded edit distance |
| Relevance scores | PARTIAL, near-flat | IMPLEMENTED, transparent lexical scores |
| Genuine embeddings | MISSING | NOT IMPLEMENTED |
| Hybrid semantic fusion | MISSING | NOT IMPLEMENTED |
| Meilisearch | PARTIAL, disabled | Unchanged and still disabled |

The public driver name remains `mysql_sql`. Storefront `/search` still uses the classic catalog list. Concierge still uses `SemanticSearchService`.
