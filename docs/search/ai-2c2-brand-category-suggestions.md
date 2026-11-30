# AI-2C.2 brand and category suggestions

Brand and category rows are active catalog records whose name or slug starts with the escaped query, and that have at least one published, search-visible product. An intent-matched slug is included even when the typed text is Bangla and does not match the English name. Empty groups are omitted in the panel. The cap is 3.

Verified on the isolated fixture:

- `aar` returns only `aarong` at `/brands/aarong`. An active brand whose only product is a draft is excluded.
- `sar` returns category `saree` at `/categories/saree`.

Live API: `q=aar` returned `/brands/aarong` and one product. `q=sare` returned category `saree`.

The storefront sends brand and category clicks to those `url` values. It does not invent destinations.
