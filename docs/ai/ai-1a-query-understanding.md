# AI-1A query understanding

Parsing is a lexicon and regular expressions in `IntentExtractionService`. It is not a multilingual model.

Handled on purpose:

| Request | Filters |
| --- | --- |
| “Show me shirts under 2000 taka.” | keyword `shirt`, max price 200000 minor |
| “আমাকে ২০০০ টাকার মধ্যে শার্ট দেখাও।” | Bangla digits normalized, `শার্ট` mapped to `shirt`, same max price |
| “Find products between 1000 and 3000 BDT.” | min and max minor units |
| “Black shirt size S.” | keyword `shirt`, variant color `black`, variant size `S` |
| “Do you have any products on sale?” | `on_sale` only when a compare-at price is higher |
| “Show me available electronics.” | category name contained in the text, availability `in_stock` |
| Brand name contained in the text, such as “Northstar” | brand slug, keyword dropped when it is only the brand name |

Also recognized as currency words: `BDT`, `৳`, `টাকা`, `taka`, `tk`.

PHPUnit (`AiCatalogGroundingTest`) passed these cases against sqlite. The live API passed the English shirt budget against the linen shirt. The live Bangla and “Black shirt size S” calls were not repeated after the rate limit returned 429.

## Unsupported

These are recorded on the extraction as notes and are not answered as facts:

- “cheaper than that”, “like the last one”, “best rated”, “5 star”
- photo, image, or visual search
- paraphrases outside the small lexicon (`শার্ট`, `ইলেকট্রনিক্স`, `কালো`, `সাদা`, plus the English color and size words above)
- a previous turn’s filters are not reapplied unless the new message repeats them

`best` only switches the intent label to `recommend`. It does not rank by quality or rating.
