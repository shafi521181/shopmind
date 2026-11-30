# AI-1B final report

AI-1C was not started. OpenAI was not called. Payments, inventory reservation, the database, and git were not changed. Nothing was deployed.

## 1. Reference files

`Design/AI Concierge/contextual_floating_ai_shopping_concierge_assistant.html` and `.png`. `Design/` was not edited.

## 2. Components

`AiConcierge`, `AiConciergeLauncher`, `AiConciergePanel`, `AiConciergeHeader`, `AiBrowsingContext`, `AiWelcomeMessage`, `AiSuggestedPrompts`, `AiConversation`, `AiMessageBubble`, `AiProductRecommendations`, `AiProductCard`, `AiChatComposer`, `AiRateLimitNotice`, `AiErrorState`. Mounted through the existing storefront `AILauncher`. Checkout shell does not mount it.

## 3. Visual fidelity

The live panel keeps the violet mark, Concierge pill, context bar, editorial welcome bubble, prompt rows, inverse user bubbles, product card, and composer. Demo claims and the full-page blur overlay are not carried over. On small screens the panel is a full-height sheet at `z-[60]` so the sticky header does not cover it.

## 4. Demo content removed

Ayesha, Gulshan-2, Dhaka Hub, Lumière, Sony XM5, Banani Vault, the sample order number, encryption, and “Bespoke Protocol” are not in the live panel.

## 5. API

`POST /api/v1/ai/sessions`, `GET /api/v1/ai/sessions/{token}`, `POST .../chat`, `POST /api/v1/ai/compare`, catalog name lookups, and the existing cart add. No new route.

## 6. Session

Created on the first send, not on render. Token and the last messages live in `localStorage` under `shopmind.ai.concierge.v1`, scoped to `guest` or `customer:{id}`. A customer token is discarded for a guest. Refresh restored the guest transcript.

## 7. Product cards

Title, ৳ price, compare-at only when the API sends a higher amount, catalog stock, variants, and the primary image. The image is loaded from the API origin. No invented rating.

## 8. Add to Bag

Requires one selected or matched in-stock variant. The browser added variant 18 and the bag count became 1. Cart and reservation code were not changed.

## 9. Context bar

Homepage: ShopMind AI. Product page: F1.1 QA Linen Shirt. No city or outlet.

## 10. Unsupported controls

Camera and microphone are disabled and labeled unavailable. No visual search and no voice transcription.

## 11. Sandbox

The bubble uses `message`. `sandbox_response` is not shown. The footer says a live model was not called unless `live_model_called` is true.

## 12. Responsive

390×844 sheet measured with the composer available and no horizontal overflow. Other listed widths were not measured in the browser.

## 13. Accessibility

Dialog label, button names, disabled camera and microphone, Escape to close, focus return, visible focus rings, a polite live region, and `motion-reduce` on the panel. Screen-reader behavior was not tested with a reader.

## 14. Automated tests

- Storefront `tsc --noEmit`: passed after the final header and image-origin edits.
- Storefront ESLint: 0 errors, 3 existing warnings (layout font, LiveAccount img, unused `appearance`).
- Storefront Vitest: 130 passed on the full suite, then the concierge file again at 8 passed after the image-origin test.
- Storefront `next build`: passed, including the image-origin rewrite and the mobile header fix.
- Laravel `tests/Feature/Api/V1/Ai`: 12 passed, 115 assertions, then `test_bangla_budget_and_price_range_and_empty_result` again after the ৳ parser fix: passed.

## 15. Browser

Recorded in `docs/ai/ai-1b-browser-tests.md`. The first ৳2,000 prompt failed until the parser accepted a currency word before the amount. Logout of a signed-in customer was not run.

## 16. Limitations

- Session history from the API is message text. Product cards after refresh come from the browser cache of the last response.
- Compare is available only when one reply contains two or more products. It was not exercised in the browser.
- Photo and voice stay off.
- `APP_URL` is still port 8000. The card rewrites `/storage/` URLs for display only.
- Customer logout in the browser was not run.
- Widths other than 390 were not measured.

## 17. AI-1C

Not started. The concierge is a catalog assistant on the AI-1A sandbox contract. A later phase can add a verified live model without replacing this panel.
