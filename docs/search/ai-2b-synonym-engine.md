# AI-2B synonym engine

`SearchSynonymDictionary` holds exact groups. Each group has one canonical and at most six surface forms. Lookup is one step. Applying canonical twice does not grow the group.

| Canonical | Forms |
| --- | --- |
| saree | sari, শাড়ি, শাড়ি |
| shirt | শার্ট |
| mobile | smartphone, মোবাইল, ফোন |
| battery | ব্যাটারি |
| green, black, white | the matching Bangla color word |
| samsung | canonical only, used for typo correction |

Not treated as synonyms: battery and power bank, cotton and comfortable clothing, saree and every outfit, mobile and every electronic device.

A token expands to its own group only. Tokens that contain a digit are never expanded.
