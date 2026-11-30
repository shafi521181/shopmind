# CAT-2.1 browser import

Admin: `http://127.0.0.1:5175/commerce/catalog/bulk`
API: `http://127.0.0.1:8011`
Browser: Playwright 1.65.1, installed Microsoft Edge, headless, viewport 1280x900 unless noted.
The shared admin on port 5174 and the shared API on port 8001 were not used for these uploads.

## Login

The first form submission did not leave `/login`. The page reported 401 and 419, and `waitForURL` timed out at 20 seconds.

A direct cookie-jar login to `POST /api/v1/auth/login` on port 8011 returned 200 for the isolated staff user. The browser context was then given those session cookies. The bulk page stayed on `/commerce/catalog/bulk` and the template button was visible. This is a real session from the isolated API. It is not a completed exercise of the login form.

## Journey that passed

- Download event filename: `catalog-import-template.csv`
- Invalid CSV showed: "This brand does not exist. Create it before importing." and "Enter a non-negative price such as 1250.00."
- Valid CSV preview table: row group `CAT21-SHIRT`, name `CAT21 Test Cotton Shirt`, action `create`, variants `2`
- Run import stayed disabled until the confirmation checkbox was checked
- After confirm, the page showed `pending`
- Worker exit code 0, `ProcessCatalogImportJob`
- Refresh showed `completed`
- Import history included `completed`
- Export products was clicked
- A second validation of the same file showed, for both data rows: "Create-only import rejected an existing SKU."
- At 390x844 the region "Catalog import and export" was visible
- One Tab moved focus to an `INPUT`
- A browser context with no session, opened on the bulk URL, redirected to `http://127.0.0.1:5175/login`

The first complete script exited 1 because a strict locator matched two SKU error rows. Those two rows were the duplicate-SKU result. A follow-up script read them and exited 0.

## Result

PASS for template download, invalid file, preview, confirmation lock, real queued execution, worker completion, history, export click, duplicate SKU display, mobile visibility, keyboard focus, and unauthenticated redirect.

PARTIAL for the login form: the isolated API accepted the session, and the form itself stopped on 419 in this headless run.
