# AI-2B ranking

Semantic fusion is not implemented. Reciprocal rank fusion is not used, because there is no second ranked list.

Lexical score, higher first, then `product_id` ascending:

| Signal | Points |
| --- | --- |
| Base | 10 |
| Normalized phrase in the document | 300 |
| Normalized phrase in the title | 200 |
| Each protected digit token that is present | 80 |
| A synonym rewrite was used | 40 |
| A typo rewrite was used | 20 |

Price, popularity, and customer history are not score features. Equal scores keep the lower product id first so order is stable.

`ranking_version` is `ai-2b.1`.
