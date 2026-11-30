# AI-2C.2 query suggestions

Query rows come only from `SearchSynonymDictionary::completions`.

A completion is a dictionary form that starts with the typed prefix, is not the same string, and is at least 2 characters. The full query and the last token are both considered. At most 4 rows are returned. Each row is `{ label, q, url }` with `url` of `/search?q=` plus the encoded form.

Verified:

- `sare` suggests `saree` and `/search?q=saree`.
- An exact dictionary form such as `শাড়ি` does not suggest itself.

These rows are dictionary completions. They are not LLM output, and this checkpoint makes no live or paid model call.

The panel also shows `View all results for “{typed query}”`, which keeps the customer’s text and encodes it into `/search?q=`.
