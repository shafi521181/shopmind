# AI-1D concierge QA

The panel was not redesigned. `Design/AI Concierge/contextual_floating_ai_shopping_concierge_assistant.html` was not edited.

## Observed on http://127.0.0.1:3000

- Launcher opens the panel (`data-concierge-panel`).
- Header reads ShopMind AI, “Catalog shopping assistant”.
- Browsing context showed “Browsing: ShopMind AI” on the homepage.
- Welcome text is present and does not use a demo customer name.
- Composer is labeled “Message the catalog assistant”.
- Photo search and voice input buttons are disabled, with “Photo search and voice input are not available.”
- Restored history rendered previous product cards, variant selects, and a Bangla turn from local storage.
- A new English query returned the grounded no-match sentence.
- Status line: “Published catalog. A live model was not called.”
- Variant select for a stale card enabled Add to Bag. The add failed and the bag stayed at 0.
- View Product points at `/products/f1-1-qa-linen-shirt`, which renders the unpublished-product state.
- Suggested prompts and the homepage marketing block still contain fixture copy such as the Gulshan sentence. That copy is the existing homepage section, not the concierge transcript, and it was not rewritten in this checkpoint.

## Not claimed from this browser pass

- A new Bangla message was not submitted. The Bangla line on screen is restored history. Storefront `ai-assistant.test.ts` already covers a Bangla locale hint with mocked content. That does not prove unrestricted language understanding.
- Multi-turn filter preservation (“under ৳3,000”, then “only black”, then “size M”) was not clicked in the browser. It remains covered by the existing conversation-context tests with a mocked provider.
- Rate-limit countdown, customer login, customer logout, and a second isolated browser profile were not executed.
- Escape was delivered to the page. The next navigation was to the product URL, so a dedicated closed-panel screenshot was not taken.
