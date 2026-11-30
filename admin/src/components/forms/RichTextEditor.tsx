import { useEffect, useId, useRef, useState } from "react";
import { AdminMediaPicker } from "@/components/media/AdminMediaPicker";
import { validateImageReference } from "@/components/media/mediaUtils";
import { isSafeUrl, richTextPlainLength, sanitizeRichText } from "@/lib/sanitize-html";

type Command =
  | "bold"
  | "italic"
  | "underline"
  | "strikeThrough"
  | "insertUnorderedList"
  | "insertOrderedList"
  | "insertHorizontalRule"
  | "removeFormat"
  | "unlink"
  | "undo"
  | "redo";

function escapeAttr(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function tableHtml(rows: number, cols: number): string {
  const head = `<thead><tr>${Array.from({ length: cols }, (_, i) => `<th>Heading ${i + 1}</th>`).join("")}</tr></thead>`;
  const body = Array.from({ length: Math.max(rows - 1, 1) }, () => `<tr>${"<td>&nbsp;</td>".repeat(cols)}</tr>`).join("");
  return `<table>${head}<tbody>${body}</tbody></table><p><br></p>`;
}

function ToolbarButton({
  label,
  onClick,
  children,
  active,
  disabled,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
  active?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={`min-w-[30px] rounded px-1.5 py-1 text-xs font-semibold admin-transition disabled:opacity-40 ${
        active ? "bg-[var(--color-primary)] text-white" : "hover:bg-[var(--color-surface-low)]"
      }`}
    >
      {children}
    </button>
  );
}

/**
 * Lightweight WYSIWYG for product/CMS long-form copy. Output is always passed through the
 * allowlist sanitizer (scripts, embeds, event handlers and unsafe URLs are removed);
 * the backend re-sanitizes on save.
 */
export function RichTextEditor({
  label,
  value,
  onChange,
  placeholder = "Write a detailed description…",
  hint,
  error,
  minHeight = 220,
}: {
  label: string;
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  hint?: string;
  error?: string;
  minHeight?: number;
}) {
  const id = useId();
  const editorRef = useRef<HTMLDivElement>(null);
  const lastEmitted = useRef<string | null>(null);
  const savedRange = useRef<Range | null>(null);
  const [sourceMode, setSourceMode] = useState(false);
  const [source, setSource] = useState("");
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [imageOpen, setImageOpen] = useState(false);
  const [imageUrl, setImageUrl] = useState("");
  const [imageAlt, setImageAlt] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    const el = editorRef.current;
    if (!el || sourceMode) return;
    if (value !== lastEmitted.current) {
      el.innerHTML = sanitizeRichText(value);
      lastEmitted.current = value;
    }
  }, [value, sourceMode]);

  function emit() {
    const el = editorRef.current;
    if (!el) return;
    const clean = sanitizeRichText(el.innerHTML);
    lastEmitted.current = clean;
    onChange(clean);
  }

  function saveSelection() {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && editorRef.current?.contains(sel.anchorNode)) {
      savedRange.current = sel.getRangeAt(0).cloneRange();
    }
  }

  function restoreSelection() {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    const range = savedRange.current;
    if (range) {
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
    }
  }

  function exec(command: Command | "formatBlock" | "insertHTML" | "createLink" | "insertText", arg?: string) {
    restoreSelection();
    document.execCommand(command, false, arg);
    saveSelection();
    emit();
  }

  function insertHtml(html: string) {
    const clean = sanitizeRichText(html);
    if (clean) exec("insertHTML", clean);
  }

  function applyLink() {
    const url = linkUrl.trim();
    if (!isSafeUrl(url, ["http", "https", "mailto", "tel"])) {
      setLocalError("Links must start with https://, http://, mailto:, tel: or /.");
      return;
    }
    setLocalError(null);
    const sel = savedRange.current;
    if (sel && !sel.collapsed) {
      exec("createLink", url);
    } else {
      insertHtml(`<a href="${escapeAttr(url)}">${escapeAttr(url)}</a>`);
    }
    setLinkOpen(false);
    setLinkUrl("");
  }

  function applyImage(src: string, alt: string) {
    const check = validateImageReference(src);
    if (!check.ok || !/^(https?:\/\/|\/)/i.test(src.trim())) {
      setLocalError(check.ok ? "Images must use an https:// URL or a /storage path." : check.error);
      return;
    }
    setLocalError(null);
    insertHtml(`<img src="${escapeAttr(src.trim())}" alt="${escapeAttr(alt.trim())}">`);
    setImageOpen(false);
    setImageUrl("");
    setImageAlt("");
  }

  function toggleSource() {
    if (sourceMode) {
      const clean = sanitizeRichText(source);
      lastEmitted.current = null;
      setSourceMode(false);
      onChange(clean);
    } else {
      setSource(value);
      setSourceMode(true);
    }
  }

  const chars = richTextPlainLength(value);
  const shownError = localError ?? error;

  return (
    <div className="flex flex-col gap-1.5 text-sm" data-testid="rich-text-editor">
      <span id={`${id}-label`} className="font-medium">
        {label}
      </span>
      <div className="overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white focus-within:border-[var(--color-primary)]">
        <div role="toolbar" aria-label={`${label} formatting`} className="flex flex-wrap items-center gap-0.5 border-b border-[var(--color-border)] bg-[var(--color-surface-low)] px-1.5 py-1">
          <select
            aria-label="Block style"
            className="mr-1 rounded border border-[var(--color-border)] bg-white px-1.5 py-1 text-xs"
            disabled={sourceMode}
            defaultValue=""
            onMouseDown={saveSelection}
            onChange={(e) => {
              const v = e.target.value;
              e.target.value = "";
              if (v) exec("formatBlock", v);
            }}
          >
            <option value="">Style…</option>
            <option value="p">Paragraph</option>
            <option value="h2">Heading 2</option>
            <option value="h3">Heading 3</option>
            <option value="h4">Heading 4</option>
            <option value="blockquote">Quote</option>
            <option value="pre">Code block</option>
          </select>
          <ToolbarButton label="Bold" disabled={sourceMode} onClick={() => exec("bold")}><b>B</b></ToolbarButton>
          <ToolbarButton label="Italic" disabled={sourceMode} onClick={() => exec("italic")}><i>I</i></ToolbarButton>
          <ToolbarButton label="Underline" disabled={sourceMode} onClick={() => exec("underline")}><u>U</u></ToolbarButton>
          <ToolbarButton label="Strikethrough" disabled={sourceMode} onClick={() => exec("strikeThrough")}><s>S</s></ToolbarButton>
          <span className="mx-1 h-4 w-px bg-[var(--color-border)]" aria-hidden />
          <ToolbarButton label="Bulleted list" disabled={sourceMode} onClick={() => exec("insertUnorderedList")}>• List</ToolbarButton>
          <ToolbarButton label="Numbered list" disabled={sourceMode} onClick={() => exec("insertOrderedList")}>1. List</ToolbarButton>
          <span className="mx-1 h-4 w-px bg-[var(--color-border)]" aria-hidden />
          <ToolbarButton
            label="Insert link"
            disabled={sourceMode}
            active={linkOpen}
            onClick={() => {
              saveSelection();
              setImageOpen(false);
              setLinkOpen((v) => !v);
            }}
          >
            Link
          </ToolbarButton>
          <ToolbarButton label="Remove link" disabled={sourceMode} onClick={() => exec("unlink")}>Unlink</ToolbarButton>
          <ToolbarButton
            label="Insert image"
            disabled={sourceMode}
            active={imageOpen}
            onClick={() => {
              saveSelection();
              setLinkOpen(false);
              setImageOpen((v) => !v);
            }}
          >
            Image
          </ToolbarButton>
          <ToolbarButton label="Insert table" disabled={sourceMode} onClick={() => insertHtml(tableHtml(3, 3))}>Table</ToolbarButton>
          <ToolbarButton label="Horizontal rule" disabled={sourceMode} onClick={() => exec("insertHorizontalRule")}>―</ToolbarButton>
          <ToolbarButton label="Clear formatting" disabled={sourceMode} onClick={() => exec("removeFormat")}>Clear</ToolbarButton>
          <span className="mx-1 h-4 w-px bg-[var(--color-border)]" aria-hidden />
          <ToolbarButton label="Undo" disabled={sourceMode} onClick={() => exec("undo")}>↶</ToolbarButton>
          <ToolbarButton label="Redo" disabled={sourceMode} onClick={() => exec("redo")}>↷</ToolbarButton>
          <span className="ml-auto" />
          <ToolbarButton label={sourceMode ? "Back to visual editor" : "Edit HTML source"} active={sourceMode} onClick={toggleSource}>
            {"</>"} HTML
          </ToolbarButton>
        </div>

        {linkOpen ? (
          <div className="flex flex-wrap items-center gap-2 border-b border-[var(--color-border)] px-2 py-1.5">
            <input
              aria-label="Link URL"
              className="min-w-[220px] flex-1 rounded border border-[var(--color-border)] px-2 py-1 text-xs"
              placeholder="https://example.com/page"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  applyLink();
                }
              }}
            />
            <button type="button" className="rounded bg-[var(--color-primary)] px-2 py-1 text-xs font-semibold text-white" onClick={applyLink}>
              Apply link
            </button>
          </div>
        ) : null}

        {imageOpen ? (
          <div className="flex flex-wrap items-center gap-2 border-b border-[var(--color-border)] px-2 py-1.5">
            <input
              aria-label="Image URL"
              className="min-w-[200px] flex-1 rounded border border-[var(--color-border)] px-2 py-1 text-xs"
              placeholder="https://cdn.example.com/photo.webp"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
            />
            <input
              aria-label="Image alt text"
              className="w-40 rounded border border-[var(--color-border)] px-2 py-1 text-xs"
              placeholder="Alt text"
              value={imageAlt}
              onChange={(e) => setImageAlt(e.target.value)}
            />
            <button type="button" className="rounded bg-[var(--color-primary)] px-2 py-1 text-xs font-semibold text-white" onClick={() => applyImage(imageUrl, imageAlt)}>
              Insert
            </button>
            <button type="button" className="rounded border border-[var(--color-border)] px-2 py-1 text-xs font-semibold" onClick={() => setPickerOpen(true)}>
              Media library
            </button>
          </div>
        ) : null}

        {sourceMode ? (
          <textarea
            aria-label={`${label} HTML source`}
            className="block w-full resize-y px-3 py-2 font-mono text-xs"
            style={{ minHeight }}
            value={source}
            onChange={(e) => setSource(e.target.value)}
          />
        ) : (
          <div
            ref={editorRef}
            role="textbox"
            aria-multiline="true"
            aria-labelledby={`${id}-label`}
            contentEditable
            suppressContentEditableWarning
            data-placeholder={placeholder}
            className="rich-text-content prose-admin max-w-none px-3 py-2 outline-none empty:before:text-[var(--color-text-secondary)] empty:before:content-[attr(data-placeholder)]"
            style={{ minHeight }}
            onInput={emit}
            onBlur={() => {
              saveSelection();
              const el = editorRef.current;
              if (el) {
                const clean = sanitizeRichText(el.innerHTML);
                if (clean !== el.innerHTML) el.innerHTML = clean;
              }
            }}
            onKeyUp={saveSelection}
            onMouseUp={saveSelection}
            onPaste={(e) => {
              e.preventDefault();
              const html = e.clipboardData.getData("text/html");
              const text = e.clipboardData.getData("text/plain");
              saveSelection();
              if (html) exec("insertHTML", sanitizeRichText(html));
              else if (text) exec("insertText", text);
            }}
          />
        )}
      </div>
      <div className="flex items-center justify-between gap-2 text-xs">
        {shownError ? (
          <span role="alert" className="font-medium text-[var(--color-danger)]">{shownError}</span>
        ) : (
          <span className="text-muted">{hint ?? "Scripts, embeds and inline event handlers are removed automatically."}</span>
        )}
        <span className="shrink-0 tabular-nums text-muted">{chars} characters</span>
      </div>

      <AdminMediaPicker
        open={pickerOpen}
        sources={["cms", "catalog"]}
        onClose={() => setPickerOpen(false)}
        onSelect={(items) => {
          const picked = items[0];
          if (picked?.url) applyImage(picked.url, imageAlt || picked.alt || "");
        }}
      />
    </div>
  );
}
