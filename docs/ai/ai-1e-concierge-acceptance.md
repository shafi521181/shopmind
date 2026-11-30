# AI-1E concierge acceptance

`live_model_called` was false for every isolated chat and for the one shared-database guest chat. Provider mode was `sandbox`. No OpenAI request was sent. Keyword parsing is not unrestricted Bangla or English understanding.

## Shared MySQL

One guest session was created. `Show me shirts under ৳2,000.` returned HTTP 200, zero products, catalog time 116 ms, total 598 ms. That matches the empty published catalog. The other scripted prompts were not repeated against MySQL because they would also be no-match and would spend the shared rate limit.

The normal Chrome pass opened the concierge panel on the homepage and closed it with Escape. It did not submit a prompt. Restored AI-1D local history was not used; that Chrome profile was empty.

## Isolated sqlite

| Prompt | Result |
| --- | --- |
| Show me shirts under ৳2,000. | QA-1E Shirt Under 2000, Sale Shirt, Sold Out Shirt. Silk Shirt at ৳4,000 excluded. Black / M variant id and ৳1,500 price matched |
| Show me shirts under ৳5,000. | Those three plus QA-1E Silk Shirt. Lamp excluded |
| আমাকে ৫০০০ টাকার মধ্যে শার্ট দেখাও। | Shirt included. Lamp excluded. This is the lexicon entry for শার্ট plus a price parse, not general Bangla |
| Black shirt size M. | Shirt with Black / M included |
| Show products on sale. | Only QA-1E Sale Shirt, on a fresh session. The same words after a color follow-up inherit the previous color and size |
| Show available products. | Sold-out shirt excluded. Lamp included. In-stock means available quantity above the low-stock threshold of 5 |
| Show products from Home. | Only the lamp. The category name must match as a whole keyword or the leftover search text filters it out |
| Compare QA-1E Shirt Under 2000 vs QA-1E Sale Shirt. | Intent `compare`. No product ids are parsed from the sentence, so the reply contains no invented products |
| Compare API with those two ids | Both products returned |
| zzzznotaproduct999 | Empty product list |

A fresh session does not inherit another session's filters.
