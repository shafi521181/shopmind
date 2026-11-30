# CAT-2.2 security regression

The new case is `CatalogTransferTest::test_oversized_and_unreadable_workbooks_do_not_expose_internals`. A 3000 KB CSV returned 422 and the body did not contain `Stack trace`. A workbook whose bytes are the text `this is not a workbook` returned 422 with code `unreadable_file`, and the body did not contain `Stack trace` or `ZipArchive`.

The same sqlite suite also ran the existing transfer and CAT-2.1 acceptance cases:

| Case | Evidence |
| --- | --- |
| Formula cells | `formula_rejected` |
| Numeric SKU cells | `sku_must_be_text` |
| Leading-zero SKU text | export and reimport case |
| Remote media URL | `remote_media_not_allowed` |
| Media reference checks | `Cat21AcceptanceTest::test_media_references_are_checked_and_existing_images_stay` |
| Support staff import and export | 403 |
| Cross-user bulk history | `test_formula_numeric_sku_and_cross_user_history_stay_blocked` |
| Replay and duplicate imports | transfer and CAT-2.1 resume tests |
| Unknown browser origin | isolated `OPTIONS` returned 204 with no `Access-Control-Allow-Origin` |

Validation was not loosened. The isolated MySQL scale test inside `Cat21AcceptanceTest` skipped, because it runs only under `phpunit.cat21.xml` against `shopmind_cat21`.

Path traversal is refused in `deleteStored` when the stored path contains `..`. A dedicated traversal upload test was not added in this checkpoint. A clock-expired session and a support-role browser session were not opened.

No shared catalog row was written by these tests. The full Laravel run used sqlite `:memory:`.
