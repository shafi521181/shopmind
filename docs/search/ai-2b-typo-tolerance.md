# AI-2B typo tolerance

`SearchTypoCorrector` compares ASCII tokens of 4 to 12 letters with the synonym canonicals.

- Length under 6: edit distance 1.
- Length 6 or more: edit distance at most 2.
- A correction is applied only when exactly one canonical matches.
- Tokens that contain a digit, including `12.8v`, `100ah`, and `128gb`, are not corrected.
- Tokens that are already synonyms are not corrected again.

Checked corrections: `sare` to `saree`, `mobail` to `mobile`, `samsng` to `samsung`.

Fuzzy matching does not scan the whole catalog text. It only proposes a dictionary word, and that word must still be present in a search document.
