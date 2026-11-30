# AI-1E configuration audit

Values were read from the running Laravel config and the storefront env. `backend/.env` was not modified. Secrets are not listed.

| Setting | Current | Local effect | Production requirement |
| --- | --- | --- | --- |
| APP_ENV | local | Debug-oriented errors and local drivers | `production` on a public host |
| APP_DEBUG | true | Stack traces can be returned | `false` before any public host. Launch-critical |
| APP_URL | http://127.0.0.1:8000 | `Storage::disk('public')->url()` emits port 8000 | Set to the public API origin. Do not point the app at `php artisan serve` just to match the file |
| Storefront API | http://127.0.0.1:8001/api/v1 | Browser and server catalog calls use Apache | Keep the API origin in `NEXT_PUBLIC_API_BASE_URL`. The storefront rewrites `/storage/` onto `NEXT_PUBLIC_API_ORIGIN` |
| Sanctum stateful domains | 127.0.0.1:3000, localhost:3000, 127.0.0.1:5174, localhost:5174 | Cookie auth for the two local SPAs | Add only the real storefront and admin origins |
| Session | driver database, domain null, same_site lax, secure null | Works on local HTTP. One host cookie is shared by staff and customer | `secure` true behind HTTPS. Separate staff and customer cookies remains an open design change |
| CORS | storefront and admin origins, credentials true | Browser cookie auth | Keep an explicit allowlist. Do not use `*` with credentials |
| Queue, cache, session | database | Jobs and sessions share MySQL | A worker must be running. Redis is optional until operations approve it |
| Redis | PHP redis extension not loaded | Database drivers are the live path | Install only with an operations decision |
| AI provider | sandbox | Concierge answers from the catalog | Leave sandbox until a provider is contracted |
| OPENAI_ENABLED | false | No client is configured | Do not enable for convenience |
| AI_LIVE_CALLS_AUTHORIZED | false | Live calls cannot start | Remains false until an operator sets it in the server environment |

Verification for a future production host: health from the public API origin, `APP_DEBUG` off, a storage image URL on that origin, a storefront page that loads the image without port 8000, and an AI chat whose `live_model_called` is still false until authorization is intentional.
