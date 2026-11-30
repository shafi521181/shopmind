# AI-2C.2 product suggestions

Product rows are lexical hits revalidated against the published catalog.

The service searches the parsed keyword. If intent removed that keyword because it duplicated a category or brand, it searches the category or brand name instead. A different dictionary completion is searched as a second pass. Ids are deduped in first-seen order. Only published, search-visible products remain. The card list is capped at 5.

Each card uses `ProductCardResource` for the commercial price, then keeps id, name, slug, `/products/{slug}`, image URL, price, and brand name/slug. The nested media resource is resolved with `resolve()` before reading `url`. Reading `url` as an array offset throws, because `ProductMedia::url()` is a method and Eloquent treats a missing attribute of that name as a relationship.

Live check, `q=sare`: Pistachio Printed and Appliqued Cotton Saree, 225000 minor units (৳2,250), compare-at 250000 (৳2,500), image present, PDP `/products/pistachio-printed-and-appliqued-cotton-saree`.

The storefront preview is a compact row: 48×48 image or an empty placeholder, name, brand, and ৳ price. A compare-at value is shown only when it is greater than the current price. No ratings are shown.

Isolated sqlite fixtures cover a published saree, a draft saree that must not appear, and six shirts capped at 5 unique ids.
