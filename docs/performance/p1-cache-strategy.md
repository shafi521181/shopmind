# P1 cache strategy

## Redis is not available here

Checked, not assumed from `.env`:

- `php -m` has no redis extension.
- `composer.json` has no `predis/predis`.
- `redis-server` was not running.
- `CACHE_STORE=database`.

A database cache would add a query on every cached read. Staff list SQL is already under 30 ms on the development data and 29 ms for a 50,000-product page, so that cache would not pay for itself and was not turned on.

## What is not cached

Orders, payments, stock balances, and per-user permission decisions are not stored in a shared cache key. Role checks still hit the database when the staff-role enum does not already grant the permission.

## If Redis is added later

Cache-aside candidates that are safe to share: category tree, brands, attribute definitions, published navigation, and store settings. Invalidate on the matching write. Analytics summaries would need an explicit generated-at label. Do not put stock or payment state in those keys.
