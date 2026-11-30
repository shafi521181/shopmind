# AI-2C.3 browser runner stability

Date: 2026-11-21

Environment: Windows 10, Playwright 1.65.1, installed Microsoft Edge channel, headless. No Playwright browser binary was downloaded. Storefront: `http://127.0.0.1:3000`.

## What was measured

`storefront/e2e/browser-lifecycle.mjs` launches Edge, opens the homepage, records the title, `data-cursor-ref` count, hydration messages, and console errors, then closes the page, the context, and the browser. Each close step has a 5 second bound.

Three consecutive quiet runs:

| Run | Page loaded | cursor-ref | Hydration warnings | App console errors | page.close | context.close | browser.close | Process exit | Duration |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | yes | 0 | 0 | 0 | ok | ok | timeout | 2 | 32.9s |
| 2 | yes | 0 | 0 | 0 | ok | ok | timeout | 2 | 45.1s |
| 3 | yes | 0 | 0 | 0 | ok | ok | timeout | 2 | 26.2s |

Browser reported: Headless Edge 157 (`HeadlessChrome/157.0.0.0 ... Edg/157.0.0.0`).

A fourth run that called only `browser.close()`, without closing the page first, also timed out. Exit 2.

## Cause

`page.close()` and `context.close()` resolve. `browser.close()` does not resolve within 5 seconds on this Edge channel launch. `browser.process` is `undefined` in Playwright 1.65.1 for this launch, so the script cannot ask Playwright for the child pid. After the timeout the script calls `process.exit`. That is why the Node process ends instead of busy-waiting. It does not mean `browser.close()` succeeded.

Edge processes started by those runs were stopped afterward so they were not left running. The user's Edge processes that were already open were not stopped.

Earlier Playwright Test worker runs are a separate failure. One worker used about 836 CPU-seconds without spawning a browser and produced no test result. Another run completed assertions and exited 1 because locators matched more than one control. Those runner hangs are not treated as product failures, and the later in-process runs are not treated as a stable Playwright Test worker.

## Status

PARTIAL. The page load and the page/context cleanup are repeatable. `browser.close()` is not. Exit code 2 is the recorded lifecycle result. Functional assertions are reported separately and are not failed because of this timeout.
