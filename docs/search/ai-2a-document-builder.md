# AI-2A document builder

`ProductSearchDocumentBuilder` reads the product and its brand, category parent, additional categories, variants, and attribute values.

## Included

Product name, summary, description, brand name, category and parent names, additional category names, attribute name plus public option label or text, and active variant names and SKUs.

Text is ordered stably, whitespace-normalized, and cut at 4,000 characters. The hash is SHA-256 of that normalized text. No LLM writes description text. Missing relations are omitted rather than invented.

## Excluded

Variant `cost_amount_minor`, inventory quantities, supplier data, customer data, and unpublished variant names. The shared document for product 24 contains `saree`, `aarong`, and `green`. A check against non-zero variant costs found no cost value in `searchable_text`.

## Eligibility

A document is built only when the product is publicly visible (`published`, `published_at` in the past), `search_visibility` is not false, the category is missing or active, and the brand is missing or active. Anything else causes the indexer to delete the document.

Eligibility is not authorization. Read APIs still apply `listPublished`.
