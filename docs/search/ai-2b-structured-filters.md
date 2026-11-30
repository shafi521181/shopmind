# AI-2B structured filters

Hard filters still come from `IntentExtractionService` and `ProductQueryService`. They run after candidate IDs are chosen.

| Cue | Filter |
| --- | --- |
| under, below, মধ্যে, moddhe, takar | maximum price in minor units |
| between A and B | minimum and maximum price |
| category or brand name present in the catalog | slug filter |
| green, black, white, red, blue, navy, সবুজ | variant color |
| size M and the existing size pattern | variant size |
| on sale, discount | sale flag |
| available, in stock | stock status |

A color or price word is a hard filter, not a soft boost. The isolated budget queries had 0 products over the stated maximum. A high lexical score cannot override that.

If a cue is not recognized, the words stay in the keyword string. `dam` and `rong` are not turned into filters.
