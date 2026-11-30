# AI-1B component architecture

The live launcher is still `AILauncher` in the storefront shell. Checkout uses `CheckoutShell` and does not mount it. `FloatingAIAssistant` now renders `AiConcierge`.

Components in `storefront/src/features/ai/concierge/`:

| Component | Role |
| --- | --- |
| `AiConcierge` | Open state, Escape, focus return, cart `addItem` |
| `AiConciergeLauncher` | 56px button |
| `AiConciergePanel` | Dialog, draft, cooldown clock |
| `AiConciergeHeader` | Title, Concierge badge, Studio, minimize, close |
| `AiBrowsingContext` | Route label |
| `AiWelcomeMessage` | Guest or first-name greeting |
| `AiSuggestedPrompts` | Supported prompts, then API follow-ups |
| `AiConversation` | Live region and scroll |
| `AiMessageBubble` | User and assistant bubbles |
| `AiProductRecommendations` | Cards and compare when two or more products |
| `AiProductCard` | Image, price, stock, variant, bag, product link |
| `AiChatComposer` | Enter to send, Shift+Enter for a newline |
| `AiRateLimitNotice` | Retry-After countdown |
| `AiErrorState` | Alert with dismiss |

Session behavior lives in `useConciergeChat`. Parsing lives in `parse.ts`. The guest or customer token is stored in `localStorage` under `shopmind.ai.concierge.v1`, together with the last rendered messages so a refresh can show the same cards. A token stored for `customer:{id}` is discarded when the owner is a guest, which covers logout.

The fixture page `storefront/src/app/(storefront)/ai/floating/page.tsx` still renders the old design fixture. The storefront launcher does not use it.

No new npm dependency was added.
