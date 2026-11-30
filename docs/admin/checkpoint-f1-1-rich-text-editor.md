# Checkpoint F1.1 — Rich Text Editor

## Editor

`admin/src/components/forms/RichTextEditor.tsx` is a dependency-free `contentEditable` editor that uses `document.execCommand`. No third-party rich text library was added.

Toolbar:
- **Formatting:** block style (paragraph, H2–H4, quote, code block), bold, italic, underline, strikethrough.
- **Lists:** bulleted and numbered.
- **Links:** insert (URL validated) and remove.
- **Inserts:** image (validated URL with alt text, or picked from the media library), 3×3 table, horizontal rule.
- **Editing:** clear formatting, undo, redo, and an HTML source view.

## Sanitization (three layers)

1. **Admin client.** `admin/src/lib/sanitize-html.ts`.
   - `sanitizeRichText` runs on every input, paste, source-view exit and hydration. Allowlisted tags and attributes only; `script`, `style`, `iframe`, `object`, `embed`, `svg` and similar are removed with their content; every `on*` attribute is dropped.
   - `isSafeUrl` strips control and whitespace characters before checking the scheme, so `java\tscript:` is caught. Links may use http, https, mailto, tel, or a relative path; inserted images go through `validateImageReference` (http/https, a root-relative path such as `/storage/...`, or a storage-relative path; `javascript:`, `data:` and `//` are refused).
2. **API (authoritative).** `backend/app/Support/RichTextSanitizer.php`.
   - A DOM-based allowlist applied in `ProductCatalogService` on create and update.
   - Unknown tags are unwrapped (their text is kept) and executable or embed tags are dropped with their content.
   - `href` / `src` schemes are checked after the same control-character normalization.
   - `target` is forced to `_blank` with `rel="noopener noreferrer"`, and an `img` without a safe `src` is removed.
3. **Storefront render.** `storefront/src/lib/safe-html.ts`.
   - `cmsBodyToSafeHtml` re-sanitizes before `dangerouslySetInnerHTML` on the PDP (`data-testid="pdp-description"`).
   - Tables, `sub`/`sup`, `code`/`pre` and `s` are allowed; protocol-relative `//` URLs are rejected; any stray `<` is escaped.
   - Plain-text descriptions (no tags) are rendered as escaped paragraphs.
   - `htmlToPlainText` generates the meta description when no SEO description is set.

## Verified behaviour

- **Admin unit tests** (`product-editor.test.ts`): scripts, `onclick`, `javascript:` (including tab- or newline-obfuscated), iframes are stripped; tables are kept.
- **Laravel** `test_rich_text_sanitizer_allowlist` checks the same behaviour on the server.
- **Storefront** `safe-html.test.ts` (7 tests) and `ProductInfoSections.test.tsx` (2 tests) cover the render path.
- **Live browser (test I + O).** Product #17's description was entered through HTML source with a script, an `onclick`, a `javascript:` link and an iframe. On the live storefront PDP it rendered with:
  - H2, bold/italic, a list and the size table intact;
  - the `javascript:` link left without an `href`;
  - the external link given `target="_blank" rel="noopener noreferrer"`;
  - no script, event-handler or iframe markup in the DOM.

## Limitations

- `execCommand` is deprecated but still supported by all evergreen browsers. Replacing it with a maintained editor library (e.g. Tiptap) would be a separate, approved dependency change.
- The editor has no image upload of its own: images come from a validated URL or the media library.
