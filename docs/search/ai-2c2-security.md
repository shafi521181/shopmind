# AI-2C.2 suggestion security

`throttle:catalog-suggest` is `Limit::perMinute(120)` per IP, registered in `AppServiceProvider`. The 121st empty request in the feature test returns 429.

`q` is validated as a string of at most 80 characters. Longer input is 422. LIKE prefixes escape `%`, `_`, and `\`.

The feature test sends `' OR 1=1 --` and expects 200 with the normal empty-or-grounded payload, not a SQL error page.

Draft products and brands that only have a draft product are absent from suggestions. The response has no score, search document, or private catalog fields. Exception text is not added to the suggestion payload. A media-resource bug that threw `ProductMedia::url must return a relationship instance` was fixed by resolving the nested resource before reading the URL. After that fix the live endpoint returned 200.

The storefront shows “Search suggestions are busy” on 429 and “Suggestions are unavailable right now” on other failures. Neither path is presented as an empty successful result.

No live model call, embedding download, or `.env` edit was made.
