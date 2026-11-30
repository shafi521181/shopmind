# P1 database optimization

The development database is small. List SQL there was already 3–38 ms. Changes below are the ones justified by `EXPLAIN` on an isolated 50,000-product database, plus one query-shape fix that was scanning every variant on each product list.

## Isolated scale database

`shopmind_p1_perf` was created and migrated on its own. The development database was not reset and no orders were inserted there. Seed script: `backend/scripts/p1_scale.php`.

Staff product list (`ProductQueryService::listForStaff`, page size 25), CLI, before the new index:

| Products | App ms | SQL ms | Queries | Count query |
| ---: | ---: | ---: | ---: | --- |
| 1,000 | 37.53 | 16.17 | 7 | 11.09 ms, `type=ALL` |
| 10,000 | 55.07 | 22.97 | 7 | 17.70 ms, `type=ALL` |
| 50,000 | 79.24 | 49.17 | 7 | 44.63 ms, `type=ALL`, about 50,008 rows |

The page select itself stayed under 5 ms. The cost that grew was `COUNT(*)` where `deleted_at` is null. No index started with `deleted_at`.

## Index

Migration `2026_11_20_000000_add_p1_product_list_index.php` adds `products_deleted_updated_id_index` on `(deleted_at, updated_at, id)`. It was applied to `shopmind_p1_perf` and then to the development database. It is additive.

After the index, the same 50,000-row list:

- App 73.62 ms, SQL 28.58 ms, 7 queries
- Count 14.26 ms, `type=ref`, `key=products_deleted_updated_id_index`, `Using index`

That is a 68% drop in the count (44.63 ms to 14.26 ms) and a 42% drop in total SQL (49.17 ms to 28.58 ms) on the same 50,000-row database.

## Product list query shape

`listForStaff` used to eager-load variants with `orWhereIn (SELECT MIN(id) FROM product_variants GROUP BY product_id)`. That subquery scanned every variant, not the current page.

It now keeps `is_default = true` or the minimum id of the same product, correlated to the page’s variant rows. On 50,000 products that variant query was 2.45 ms for the 25-row page.

The list paginator selects the columns the list resource returns (id, brand, category, name, slug, status, currency, price, featured, timestamps). It does not select `summary` or `description`. The JSON resource was already omitting those fields, so the development payload stayed 11,225 bytes.

## What was not changed

No index was added for queries whose plan was already a small range. Article list queries now omit the `body` column. CMS page lists already use `withCount('sections')` rather than embedding section trees. Analytics SQL on the development data is 27 queries and about 34 ms; it was not rewritten.
