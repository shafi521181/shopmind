# AI-2A search quality baseline

The quality set is synthetic and runs in SQLite. It is not the shared saree. Isolated fixtures: a ৳2,250 Aarong cotton saree with a Green variant, a ৳4,000 red silk saree, a `12.8V 100Ah Solar Battery`, a `128GB Black Phone` whose variant name is Black, and a cotton shirt.

| Query | Result | Class |
| --- | --- | --- |
| saree | Cotton saree returned | Exact / partial lexical |
| cotton saree | Cotton saree returned | Phrase inside the title |
| Aarong saree | Cotton saree returned | Brand plus category text |
| green saree | Green saree returned, red saree excluded | Variant filter on the catalog |
| saree under 2500 taka | ৳2,250 included, ৳4,000 excluded | Price filter on `default_price_amount_minor` |
| ২৫০০ টাকার মধ্যে শাড়ি | Same budget result | Digit fold plus `শাড়ি` lexicon alias |
| 12.8V 100Ah battery | Battery fixture returned | Remaining lexical token after intent cleanup |
| 128GB black phone | Phone fixture returned | Color filter plus remaining token |
| comfortable cotton clothing | Empty | Unsupported semantic paraphrase |
| zzzz-not-a-product | Empty | No match |

Shared API, fresh requests, after the one published product was indexed:

| Query | Products | Fallback |
| --- | --- | --- |
| saree, cotton saree, Aarong saree, green saree, saree under 2500 taka, শাড়ি | The existing saree | false |
| comfortable cotton clothing | none | true |
| zzzz-not-a-product | none | true |
| `%' OR 1=1 --` | none | true |

No semantic recall or ranking improvement is claimed. `comfortable cotton clothing` does not match a cotton saree. That is the correct lexical result.
