# Checkpoint I — Runtime Route Fixes

## Reported H symptoms vs I findings

| Route | H symptom | Root cause | I result on `next start :3011` |
|-------|-----------|------------|--------------------------------|
| `/brands` | timeout / 500 | Corrupted `.next` chunks under `next:dev` | **200** (~0.5s) |
| `/products/sony-wh-1000xm5` | timeout / 500 | Same | **200** (~4.5s cold) |
| `/orders/confirmation` | abort | Same / load contention | **200** (~0.3s) |
| `/sitemap.xml` | HTTP 500 | Missing webpack chunk `3897.js` in corrupted build; also hardened API timeouts | **200** |

## Non-defect environmental fix

1. Stop stale Node listeners on 3000/3010  
2. Delete `.next`  
3. `npx next build` (EXIT 0)  
4. `npx next start --port 3011`  

## Code hardening

- `sitemap.ts` / `liveCmsArticles`: 4s API timeout; failures never abort static sitemap entries  
- Playwright isolation so acceptance never attaches to broken `next:dev`

## Smoke matrix (production server)

All of: `/`, `/shop`, `/categories/electronics`, `/brands`, `/products/sony-wh-1000xm5`, `/cart`, `/checkout`, `/orders/confirmation`, `/orders/track`, `/ai`, `/search`, `/compare`, `/wishlist`, `/deals`, `/journal`, `/about`, `/help`, `/contact`, `/corporate`, `/account`, `/login`, `/sitemap.xml`, `/robots.txt` → **HTTP 200**.
