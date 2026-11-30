# AI-1E browser hydration

Browser: headless Chrome 157, user-data directory under the temp folder, remote debugging only for this run. It is not the IDE browser.

Homepage http://127.0.0.1:3000/:

- `data-cursor-ref` count: 0
- Body text includes “Categories unavailable”
- No console message matched hydration, “did not match”, warning, or error
- Runtime exception count: 0
- The Next dev log for this run did not record a hydration mismatch or a port-8000 connection refusal

The category grid was the empty state, so an image-url mismatch could not appear. A populated catalog was not rendered in any browser because MySQL has no published products and none were inserted.

Classification: no application hydration mismatch was observed on the empty catalog in a normal browser. The earlier IDE badge remains explained by `data-cursor-ref` injection when that browser is used. The warning was not suppressed. Populated-catalog hydration is NOT TESTED.
