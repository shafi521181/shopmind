# AI-2A multilingual normalization

`SearchTextNormalizer` is deterministic. It is not translation and it is not semantic understanding.

It applies Unicode NFKC when the intl normalizer exists, folds English case, maps Bangla digits `০-৯` to `0-9`, rewrites `৳` and `টাকা` to the token `taka`, turns other punctuation into spaces, and collapses whitespace. Dots, plus signs, and hyphens remain so values such as `12.8V` and SKUs stay recognizable. Query tokenization keeps at most 12 unique tokens and drops one-character tokens that contain no digit.

`৳5000`, `5000 taka`, and `৫০০০ টাকা` all yield the tokens `5000` and `taka`. Token order is not forced to be identical.

The existing intent lexicon now maps `শাড়ি` and `শাড়ি` to `saree`, in the same way it already mapped `শার্ট` to `shirt`. Other Bangla sentences are not translated. `comfortable cotton clothing` is not rewritten into a catalog category.

Intent extraction can still remove budget numbers and some attached model tokens before the query reaches the index. The document itself keeps those tokens. A query that survives as `battery` can match a `12.8V 100Ah` battery only because `battery` remains in the title.
