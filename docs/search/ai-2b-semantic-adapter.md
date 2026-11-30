# AI-2B semantic adapter

`DisabledSemanticRetrieval` is the semantic port.

`available()` is false. `search()` returns an empty list. It does not invent vectors, call OpenAI, or download a model.

No local embedding runtime was present and authorized. Installing a model or a vector service was not approved. Synonym and typo matches are not labeled as semantic similarity.

`semantic_available` on `GET /api/v1/ai/search` is false. Retrieval mode is `lexical_enhanced` or `lexical_fallback`. It is not `hybrid`.
