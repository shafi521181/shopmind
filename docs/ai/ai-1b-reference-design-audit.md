# AI-1B reference design audit

Reference files, read only:

- `Design/AI Concierge/contextual_floating_ai_shopping_concierge_assistant.html`
- `Design/AI Concierge/contextual_floating_ai_shopping_concierge_assistant.png`

`Design/` was not edited. The page chrome around the panel (demo header, blurred homepage, footer, payment brands) is the design mock of a storefront. It was not copied onto the live site.

## Kept from the panel

- Fixed panel, 440px wide, 720px tall, `bottom-6 right-8`, white surface, 28px-scale radius, shadow `0 24px 60px -12px rgba(26,28,26,.25)` plus a violet hairline.
- Header: 32px violet circle, `auto_awesome`, Playfair “ShopMind AI”, Concierge pill on `primary-fixed`, minimize, Studio, close.
- Context bar with the sensors icon and “Browsing:”.
- Welcome bubble: assistant circle, `rounded-xl rounded-tl-sm`, surface-container-low.
- Suggested rows: left aligned, primary text, arrow.
- User bubble on inverse surface with a person icon.
- Product card: 80px image, category eyebrow, title, price, stock line, inverse “Add to Bag”, second action.
- Composer: camera, microphone, field, violet send button.
- Launcher: 56px violet circle. It is hidden while the panel is open, matching the reference `hidden` launcher.

Colors, Playfair Display, Plus Jakarta Sans, and Material Symbols were already in the storefront theme. No Tailwind CDN was added.

## Removed from the live panel

| Reference | Live replacement |
| --- | --- |
| “Autonomous Shopping Advisor · Dhaka Hub” | “Catalog shopping assistant” |
| “Gulshan-2 Sync” | Removed. No location is inferred. |
| “Good afternoon, Ayesha” and Greater Dhaka stock | “Hello” plus the signed-in first name only |
| “Lumière Engine” | “Catalog assistant” |
| XM5 / XM4, monsoon, Banani Vault, Save ৳2,600 | Real catalog cards only |
| Order #SM-2026-001284 | Not offered |
| “Encrypted & Authorized Post-Purchase Sync”, “Bespoke Protocol v4.2” | “Published catalog. A live model was not called.” unless `live_model_called` is true |
| Full-page blur overlay | Not used, so shopping and the cart drawer stay usable |
| Camera and microphone as working search | Disabled, with “not available” labels |

Studio links to the existing `/ai` route. Minimize and close both dismiss the panel.

Mobile uses the same panel as a full-height sheet (`100dvh`, safe-area padding on the composer) instead of the desktop 440×720 frame.
