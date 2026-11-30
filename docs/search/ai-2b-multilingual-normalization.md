# AI-2B multilingual normalization

`SearchTextNormalizer` is unchanged in role: Unicode NFKC, case folding, Bangla digits, `৳` and `টাকা` to the token `taka`, punctuation to spaces. Dots in values such as `12.8V` stay.

Intent parsing now also maps these exact shopping words before filter extraction:

- `sari` to `saree`
- `সবুজ` to `green`
- `ব্যাটারি` to `battery`
- `মোবাইল` and `ফোন` to `mobile`
- `takar` to `taka`
- `moddhe` to `মধ্যে`

This is a dictionary, not Banglish translation. Words such as `dam` and `rong` are not guessed.

Price numbers next to `under`, `between`, or `taka` are removed from the keyword string after the price filter is captured. Unit tokens are masked first so they survive: `12.8V`, `100Ah`, `100Wh`, `128GB`, `51.2V`. `12.8V` is not rewritten to `128V`. `100Ah` is not treated as `100Wh`. Model numbers that are not price cues, such as `4060` beside `RTX`, are not stripped as currency.
