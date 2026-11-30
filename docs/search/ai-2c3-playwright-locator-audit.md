# AI-2C.3 Playwright locator audit

The first headless acceptance run failed before measuring behavior because locators matched more than one control.

| Locator | What it matched | Resolution |
| --- | --- | --- |
| `option` name `saree` | The query suggestion, the category suggestion, and the product option whose name contains "Saree" | Scope to `group` "Suggestions", "Products", or "Categories" inside `listbox` "Search suggestions" |
| `button` name `Clear Search` | The results clear control and "Clear search & filters" | Exact name `Clear Search`, scoped to `#main-content` |
| `button` name `Add to Bag` | The purchase button and other add buttons | `#main-content` button whose name starts with `Add to Bag —` (the priced purchase control) |
| text `Your shopping bag is empty` | The cart empty sentence and the drawer sentence that continues "Start shopping." | Exact string, scoped to `#main-content` |
| `button` name `/Remove/` | The line remove control and a coupon remove control when a coupon exists | Exact name `Remove` inside `#main-content` |
| product `option` exact name | The option's accessible name also includes the brand and price | Name regex scoped to the Products group |

`#main-content` is the existing skip-link target. The storefront shell does not render a `<main>` landmark around search and product pages. The cart page does render its own `<main>` inside that region.

Customer-facing labels were not renamed to satisfy the tests. Group labels match the visible headings. Those headings are `aria-hidden` because a listbox group may contain options, not headings. The visible heading text is unchanged.

The Playwright spec is `storefront/e2e/search-acceptance.spec.ts`. The run that produced the final evidence is `storefront/e2e/run-search-final.mjs`, because the Playwright Test worker did not stay stable on this machine.
