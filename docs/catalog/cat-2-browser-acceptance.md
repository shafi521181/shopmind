# CAT-2 browser acceptance

The admin at `http://127.0.0.1:5174/commerce/catalog/bulk` was opened while already signed in. The page showed Bulk operations, the category and brand id fields, the disabled “Apply to 0 products” button, and the import/export region.

The product checkbox for “Pistachio Printed and Appliqued Cotton Saree” was not selected. No file was uploaded. Validate stayed disabled. No import was confirmed.

These read-only calls returned HTTP 200 from `http://127.0.0.1:8001`:

- `GET /api/v1/staff/catalog/transfers/template?format=csv` in 254 ms
- `GET /api/v1/staff/catalog/transfers/history` in 251 ms
- `POST /api/v1/staff/catalog/transfers/export` in 255 ms

History rendered no rows, which matches an account with no import jobs. No error toast appeared.

File upload, validation preview, confirmation, and import progress were not clicked on this server. Those states are covered by `CatalogTransferPanel.test.tsx` against a mocked API. A phone-width pass and a screen reader were not run. The controls on the desktop snapshot have accessible names.
