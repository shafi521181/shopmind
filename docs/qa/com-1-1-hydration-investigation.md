# COM-1.1 hydration investigation

## What was observed

On the storefront in the Cursor IDE browser, the Next.js issues badge reported a large hydration mismatch (about 1516 issues on the homepage during this checkpoint). Opening the overlay showed the first diff as server HTML that contained `data-cursor-ref="e0"` against the client text “Skip to content”.

A later shop page in the same browser had 298 `data-cursor-ref` attributes on the document. The badge text was not present in `document.body` on that later capture.

## Cause

The IDE browser injects `data-cursor-ref` onto elements before hydration. Those attributes are not produced by the storefront render. The mismatch is instrumentation, not a date, locale, random-id, cart, or auth mismatch in application code.

Existing `suppressHydrationWarning` on the cart tab and countdown was already present and was not the overlay’s first diff. The layout font warning (`@next/next/no-page-custom-font`) is an ESLint warning, not this hydration diff.

## Resolution

No application change. React Strict Mode was not disabled. Hydration was not suppressed to hide the badge.

A clean Playwright browser without `data-cursor-ref` was not run. Status for a non-instrumented browser: NOT TESTED.

Pages exercised in the instrumented browser this checkpoint: shop, cart drawer, checkout, order confirmation, and the admin order page. Homepage, customer dashboard, order history, guest tracking, and the returns page were not each reopened after this diagnosis. Their earlier SF-3/COM-1 badges are the same instrumentation class, not a separately proven application defect.
