# AI-2B relevance evaluation

Isolated SQLite catalog. Labels are fixture attributes (kind, color, brand, price, spec), not the ranker's own output.

| Set | Size |
| --- | --- |
| Products, including 2 unpublished | 80 |
| Queries | 60 |
| Queries with a relevant set | 55 |
| Queries expected to return nothing | 5 |

Unpublished products in the result set: 0. Price-filter violations: 0.

Lexical enhanced versus the AI-2A phrase baseline on the same judgments:

| Metric | Phrase baseline | Lexical + synonyms + typos |
| --- | --- | --- |
| Precision@5 | 0.691 | 0.756 |
| MRR@10 | 0.800 | 0.964 |
| Recall@10 | not separately stored for the baseline | 0.884 |
| NDCG@10 | not separately stored for the baseline | 0.969 |
| Typo-query MRR@10 | 0.333 | 1.000 |

Per language, lexical enhanced MRR@10:

| Language | MRR@10 |
| --- | --- |
| English | 0.969 |
| Bangla, 4 queries | 0.875 |
| Banglish, 3 queries | 1.000 |

The Bangla query `ব্যাটারি` returned a relevant battery at rank 2, so its MRR is 0.5. The other labeled Bangla queries were rank 1.

`comfortable cotton clothing` is still a no-match. That paraphrase is not a synonym.

Genuine hybrid retrieval was not measured. There are no embeddings.

These figures are an 80-product fixture. They are not a production relevance claim.
