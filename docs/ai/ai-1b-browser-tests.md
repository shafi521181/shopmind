# AI-1B browser tests

Live storefront `http://127.0.0.1:3000`, API `http://127.0.0.1:8001`. Guest. The IDE browser’s Next.js overlay reported a hydration mismatch in `CategoryGridSection`, which is outside the concierge. Homepage SSR also logged `ECONNREFUSED 127.0.0.1:8000` from an existing `APP_URL` call. Those were not changed.

| Step | Result |
| --- | --- |
| 1. Homepage | Opened. Catalog rails rendered. |
| 2. Open concierge | Panel opened. Browsing: ShopMind AI. Guest greeting. Camera and microphone disabled. Footer: “Published catalog. A live model was not called.” |
| 3–5. Shopping query | The first `Show shirts under ৳2,000` returned no products because the parser kept the word “taka” and missed the amount. After the parser fix, the same prompt returned F1.1 QA Linen Shirt, ৳1,990, compare-at ৳2,400, In stock, five variants with their own stock labels. |
| 6–7. Product detail and return | View Product went to `/products/f1-1-qa-linen-shirt`. The panel stayed open and the bar changed to “Browsing: F1.1 QA Linen Shirt”. |
| 8. Bangla | `আমাকে ৫০০০ টাকার মধ্যে শার্ট দেখাও` returned the same linen shirt at ৳1,990. |
| 9. No match | `zzzznotaproduct999` returned “No published products match this request.” |
| 10. Add to Bag | Selected Black / M (variant 18). Bag count went from 0 to 1. |
| 11. 429 | After further sends the panel showed “Too many requests. Wait 79s before sending again. Your draft is kept.” The draft was `nomatch extra 17`. No automatic retry. |
| 12. Refresh | Reload restored 8 messages, the linen card, and the guest token. The image loaded from `http://127.0.0.1:8001/storage/...` at 600px wide. |
| 13. Logout | Not executed. The browser was a guest (Sign in was visible). Dropping a `customer:{id}` token for a guest is covered by the unit test. |
| 14. 390px | Panel measured 390×844, left 0, no horizontal overflow, composer present. Header title stayed on one line after the nowrap fix. |
| 15. Console and network | Chat calls returned catalog JSON, then 429. Hydration overlay and the port 8000 refusal are recorded above. Checkout at `/checkout` has no launcher; Place Cash on Delivery order stayed visible. |

320, 375, 430, 768, and 1440 were not separately measured in the browser. The panel uses the same sheet below `md` and the 440px frame from `md` up.
