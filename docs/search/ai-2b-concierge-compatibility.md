# AI-2B concierge compatibility

Chat still goes through `ShoppingAssistantService` and `SemanticSearchService`. Live calls stay unauthorized. The isolated follow-up test sent `Show shirts under 3000 taka` and then `Only black` in one session. The black shirt under the budget stayed, and the white shirt and the black shirt above the budget did not. `live_model_called` was false.

The compare sentence that cleans to `shirt shirt` still returns no products. Expansion does not turn that repeated token into a match-all.

A short follow-up such as `Only black` still keeps the earlier budget and product word. A later message that names a category or brand, including `সবুজ শাড়ি`, starts a new subject. It does not keep the previous keyword or budget. That matters because a category word is removed from the keyword string, which used to look like an empty follow-up and restore the old constraints.

Session ownership, expiry, and guest rules were not rewritten. They remain covered by the existing AI tests.
