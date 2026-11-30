# CAT-1 AI integration

Live calls stayed off. `live_model_called` was false on every shared chat.

| Prompt | Session | Result |
| --- | --- | --- |
| Show products under ৳5,000. | Fresh | The saree. Price on the later Bangla card was 225000 minor units |
| Show shirts under ৳2,000. | Same session | No products. The saree is not a shirt |
| Show products on sale. | Fresh | The saree. Compare-at is above the selling price |
| Show black products. | Fresh | No products. Colors are Cyan and Green |
| আমাকে ৫০০০ টাকার মধ্যে পণ্য দেখাও। | Fresh, after the lexicon change | The saree |

`পণ্য` was not treated as a generic product word, so the Bangla budget sentence kept a keyword and matched nothing. `IntentExtractionService` now strips `পণ্য` the same way it strips the English word “products”. That is keyword parsing, not general Bangla understanding. The isolated test asserts the sentence returns the fixture shirt. Apache then returned the saree for the same sentence.

Compare of two products was not run against shared data because only one product is published. The isolated compare API from AI-1E still requires explicit product ids and does not invent products.
