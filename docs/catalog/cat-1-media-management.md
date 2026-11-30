# CAT-1 media management

`MediaService` accepts jpeg, png, and webp up to 5 MB. The stored name is a UUID plus an extension from the detected MIME, not the client filename. Alt text, sort order, primary flag, and optional variant id are stored. A PDF upload is rejected. The isolated test covered a valid image and a PDF rejection.

Public image URLs come from `Storage::disk('public')->url()`. The disk URL is `APP_URL/storage`. `APP_URL` is still `http://127.0.0.1:8000`, so the API returned:

`http://127.0.0.1:8000/storage/catalog/products/24/95008982-6f1c-468c-97ca-722cd520060c.jpg`

`backend/.env` was not edited. No port is hardcoded in `MediaService`.

Headless Chrome on the product page requested the same file through Next image optimization with the URL rewritten to `http://127.0.0.1:8001/storage/...`. The storefront rewrite is working for this page. Clients that use the raw API URL still receive port 8000 until `APP_URL` is changed in a deploy environment.
