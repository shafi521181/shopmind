# CAT-2.1 multi-variant acceptance

Database: `shopmind_cat21`. The shared saree was not part of this data.

## Automated result

`vendor\bin\phpunit -c phpunit.cat21.xml --group cat21-functional`

- Tests: 7
- Assertions: 116
- Exit code: 0
- Duration: 1 minute 47.453 seconds
- Memory: 14.00 MB
- PHPUnit deprecations on that run: 7, from docblock `@group` tags. Those tags were then converted to `#[Group]`.

The same functional class also passed on sqlite `:memory:` before the MySQL run: 7 passed, 1 skipped (the MySQL scale test), 116 assertions, exit 0. The sqlite run is not the MySQL evidence.

## What the two-variant test checked

CSV rows for `CAT21 Test Cotton Shirt`:

- `CAT21-SHIRT-BLACK-M`, Color Black, Size M, price 180000 minor units
- `CAT21-SHIRT-BLACK-L`, Color Black, Size L, price 185000 minor units

Preview status was `ready` and the product count was still 0. Summary was 1 product to create and 2 variants to create. After execute:

- 1 product
- status draft
- `published_at` null
- brand and category ids matched the isolated fixtures
- 2 variants with the SKUs, prices, and labels above
- 0 inventory balances
- 0 search documents while draft

Executing the same job again left 1 product and 2 variants. A second upsert of the same file also left 1 product. A conflicting file that repeated Size M under a new SKU returned `duplicate_combination` and `sku_exists` and left the variant count at 2.

## Browser import of the same shape

The isolated admin later imported `cat21-shirt.csv` through the bulk page. A direct database read on `shopmind_cat21`, before publication, printed:

- products=1
- status=draft
- published_at=null
- brand=CAT21 Mill
- category=CAT21 Shirts
- variants=2
- media=0
- inventory=0
- search_documents=0
- `CAT21-SHIRT-BLACK-M price=180000 attrs=Black/M`
- `CAT21-SHIRT-BLACK-L price=185000 attrs=Black/L`

## Result

PASS. One parent, two variants, draft publication, no inventory row, and a repeated import did not duplicate the product.
