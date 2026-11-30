# AI-2B API compatibility

`GET /api/v1/ai/search` keeps `q`, `locale`, and `session_token`. The product card shape is unchanged. `retrieval_driver` is still `mysql_sql` when the SQL index returns cards, and `mysql_sql_fallback` when the classic list is used.

Optional fields added:

- `retrieval_mode`: `lexical_enhanced` or `lexical_fallback`
- `ranking_version`: `ai-2b.1`
- `semantic_available`: false
- `result_count`

No embedding, score weights, or document text is returned. `relevance_score` was already present and remains a rank signal, not a probability.
