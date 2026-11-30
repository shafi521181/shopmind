# AI-2C.2 suggestion API

`GET /api/v1/catalog/search/suggestions`

Query parameter `q`: optional string, max 80 characters. A missing or short query (under 2 characters) returns 200 with empty groups. 81 characters returns 422. The route is registered before `products/{slug}` and uses `throttle:catalog-suggest`.

Envelope, matching `ApiResponse::data`:

```json
{
  "data": {
    "query": "sare",
    "groups": {
      "queries": [{ "label": "saree", "q": "saree", "url": "/search?q=saree" }],
      "products": [{
        "id": 24,
        "name": "Pistachio Printed and Appliqued Cotton Saree",
        "slug": "pistachio-printed-and-appliqued-cotton-saree",
        "url": "/products/pistachio-printed-and-appliqued-cotton-saree",
        "image_url": "http://127.0.0.1:8000/storage/catalog/products/24/....jpg",
        "price": {
          "amount_minor": 225000,
          "formatted": "2250.00",
          "compare_at_amount_minor": 250000,
          "compare_at_formatted": "2500.00"
        },
        "brand": { "name": "Aarong", "slug": "aarong" }
      }],
      "brands": [{ "id": 24, "name": "Aarong", "slug": "aarong", "url": "/brands/aarong" }],
      "categories": [{ "id": 24, "name": "Saree", "slug": "saree", "url": "/categories/saree" }]
    }
  }
}
```

The live `q=sare` response on 2026-11-21 contained the published saree at `amount_minor` 225000 and compare-at 250000, query `saree`, and category `saree`. `q=aar` contained brand `/brands/aarong`. No `score` field is returned. Image hosts stay on the storage URL; the storefront rewrites them with `apiAssetUrl` before `next/image`.

`GET /api/v1/catalog/products` and `GET /api/v1/ai/search` are unchanged. AI search still reports `semantic_available: false`.
