# AI-2C.2 browser acceptance

Environment: Cursor IDE browser against `http://127.0.0.1:3000` and API `http://127.0.0.1:8001`. The DOM contained 104 `data-cursor-ref` attributes injected by the IDE. This is not a clean headless Chrome run. No visible “Hydration” or “Unhandled Runtime Error” text was on the page. A `nextjs-portal` node is present because Next.js dev tools are mounted.

| Check | Result |
| --- | --- |
| Header search opens and accepts focus | PASS at desktop width |
| English `sare` suggestions | PASS: `saree`, the published saree at ৳2,250 with ৳2,500 compare-at, category Saree, view all |
| ArrowDown + Enter | PASS: navigated to `/search?q=saree` |
| Results page shows the product | PASS, price text present, empty state not shown, no horizontal overflow |
| Mobile Open search at 375 | PASS: dialog, focused combobox, Close search |
| Bangla `শাড়ি` | PASS: same product and prices, view all keeps the Bangla query |
| Escape | PASS: search dialog closed, focus returned to Open search |
| Bag overlap at 375 and 390 | PASS: when the rectangles overlap, the hit target is Clear Search |
| 1440, 768, 430, 390, 375, 320 overflow | PASS: no horizontal overflow |
| 768 controls | PASS: header combobox shown, Open search hidden |
| Clean headless Chrome | NOT TESTED |

The shopping-bag dialog element stays in the DOM from the existing cart drawer. The search overlay was not that dialog.
