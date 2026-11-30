# AI-2B lexical retrieval

`LexicalCandidateRetriever` reads `product_search_documents.searchable_text`.

Order of evidence:

1. The normalized phrase appears in the document or the normalized title.
2. Every planned token appears. Synonym forms for one token are OR. Tokens are AND.
3. Digit tokens must match exactly.

The candidate pool is capped at 50. `listPublished` then applies publication and the explicit filters. Scores are not a reason to keep a product the catalog rejects.

MySQL `FULLTEXT` is still not used. Bangla matching is dictionary and `LIKE`, not a full-text language analyzer. `LIKE` on the document text is a scan. The shared table still has one row, so this is not a large-catalog plan.

Phrase-only mode remains available as `shopmind.ai.search.mode = lexical`.
