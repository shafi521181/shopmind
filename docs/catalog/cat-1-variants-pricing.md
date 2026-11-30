# CAT-1 variants and pricing

Variant axes are attributes, not fixed size and color columns. A fashion variant can be named `Black / M`. An electronics or battery variant uses the same option tables. The isolated shirt used the name `Black / M`. The shared saree uses color names Cyan and Green.

Each variant has its own SKU, price, compare-at price, currency, and status. Duplicate option combinations return `duplicate_variant_combination`. Prices are unsigned minor units. Compare-at below the selling price is rejected. Display uses `PricePresenter` and does not calculate with floats.

Cart add of Green (`id` 25) stored unit price 225000 and SKU `PISTACHIO-PRINTED-AND-AP-GREEN`. The line was removed afterward. No order was placed. Checkout pricing was not re-run against this product.

Sale detection is compare-at greater than price, with optional sale start and end. A fresh concierge session for “Show products on sale.” returned this saree. `live_model_called` was false.
