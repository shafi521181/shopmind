# CAT-2.2 admin authentication

Isolated API: `http://127.0.0.1:8012`. Isolated admin: `http://127.0.0.1:5176`. The shared API port 8001 and admin port 5174 were not retargeted. `backend/.env` was not edited.

## Root cause

Headless Edge on port 5176 posted the login form directly to port 8012. `document.cookie` on the admin origin contained `XSRF-TOKEN`, and `POST /api/v1/auth/login` still returned 419. The session cookie is HttpOnly and was not present on the cross-port POST that the browser actually sent. A cookie-jar API login is a different request and is not evidence that the form succeeded.

`OPTIONS` from `Origin: https://evil.example` to `http://127.0.0.1:8012/api/v1/health` returned `HTTP/1.0 204` with `Vary: Origin, Access-Control-Request-Method` and no `Access-Control-Allow-Origin`.

## Fix

`admin/vite.config.ts` proxies `/sanctum` and `/api` only when `VITE_DEV_API_PROXY` is set. `changeOrigin` is false. The default admin dev server, with that variable unset, does not proxy and still uses port 5174. No test port is hardcoded. CSRF, Sanctum stateful domains, and credentialed CORS were not widened.

The isolated run set `VITE_DEV_API_PROXY=http://127.0.0.1:8012` and pointed the admin API base at `http://127.0.0.1:5176`, so the browser called the admin origin and Vite forwarded to the isolated API.

## Browser results

Clean headless Edge through the proxy:

| Step | Result |
| --- | --- |
| Login without a CSRF cookie | 419 |
| Wrong password with a valid cookie | 422 |
| Form login | 200, then `http://127.0.0.1:5176/` |
| Refresh | stayed on `http://127.0.0.1:5176/` |
| Catalog bulk | `http://127.0.0.1:5176/commerce/catalog/bulk` |
| Sign out | `http://127.0.0.1:5176/login` |
| Protected bulk route after logout | redirected to `http://127.0.0.1:5176/login` |

Direct cross-port form login remained 419. That is the runner configuration, not a CSRF bypass.

A clock-expired session was not tested. A support-role browser login was not tested. Support import and export denial remains the existing `CatalogTransferTest` case, which passed in the sqlite suite.
