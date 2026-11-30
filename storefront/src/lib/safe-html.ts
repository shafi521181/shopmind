/**
 * Minimal HTML sanitizer for CMS article bodies and product descriptions.
 * Strips scripts, event handlers, unsafe URLs, and dangerous tags.
 * Not a full DOMPurify replacement — intentionally conservative allowlist.
 * Product descriptions are also sanitized server-side (RichTextSanitizer); this is defence in depth.
 */

const ALLOWED_TAGS = new Set([
  "p",
  "br",
  "strong",
  "em",
  "b",
  "i",
  "u",
  "s",
  "sub",
  "sup",
  "code",
  "pre",
  "ul",
  "ol",
  "li",
  "h2",
  "h3",
  "h4",
  "blockquote",
  "a",
  "img",
  "figure",
  "figcaption",
  "hr",
  "span",
  "div",
  "table",
  "thead",
  "tbody",
  "tfoot",
  "tr",
  "th",
  "td",
]);

const ALLOWED_ATTRS = new Set([
  "href",
  "src",
  "alt",
  "title",
  "class",
  "rel",
  "target",
  "colspan",
  "rowspan",
  "width",
  "height",
]);

const DROP_WITH_CONTENT = /<(script|style|iframe|object|embed|template|noscript|svg|math|textarea|select)\b[\s\S]*?<\/\1\s*>/gi;

function decodeEntities(value: string): string {
  return value
    .replace(/&#x([0-9a-f]+);?/gi, (_, hex: string) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&#(\d+);?/g, (_, dec: string) => String.fromCharCode(Number(dec)))
    .replace(/&colon;/gi, ":")
    .replace(/&tab;/gi, "\t")
    .replace(/&newline;/gi, "\n")
    .replace(/&amp;/gi, "&");
}

/** href: http(s)/mailto/tel or relative; src: http(s) or relative. */
export function isSafeHtmlUrl(raw: string, kind: "href" | "src"): boolean {
  const normalized = Array.from(decodeEntities(raw))
    .filter((ch) => ch.charCodeAt(0) > 0x20)
    .join("")
    .toLowerCase();
  if (!normalized) return false;
  if (normalized.startsWith("//")) return false;
  const scheme = /^([a-z][a-z0-9+.-]*):/.exec(normalized)?.[1];
  if (!scheme) return true;
  return kind === "href" ? ["http", "https", "mailto", "tel"].includes(scheme) : ["http", "https"].includes(scheme);
}

export function sanitizeCmsHtml(input: string): string {
  if (!input) return "";

  let html = input
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(DROP_WITH_CONTENT, "")
    .replace(/<\/?(script|style|iframe|object|embed|link|meta|base|form|input|button)\b[^>]*>/gi, "");

  html = html.replace(/<\/?([a-z][a-z0-9]*)\b([^>]*)>/gi, (match, tag: string, attrs = "") => {
    const name = tag.toLowerCase();
    if (!ALLOWED_TAGS.has(name)) return "";
    if (match.startsWith("</")) return `</${name}>`;

    const safeAttrs: string[] = [];
    const attrRe = /([a-z0-9:-]+)\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/gi;
    let m: RegExpExecArray | null;
    let hasSrc = false;
    let externalLink = false;
    while ((m = attrRe.exec(attrs))) {
      const attr = (m[1] ?? "").toLowerCase();
      if (!ALLOWED_ATTRS.has(attr) || attr === "rel") continue;
      let value = m[3] ?? m[4] ?? m[5] ?? "";
      if (attr === "href" || attr === "src") {
        if (!isSafeHtmlUrl(value, attr)) continue;
        if (attr === "src") hasSrc = true;
        if (attr === "href" && /^https?:/i.test(value.trim())) externalLink = true;
      }
      if ((attr === "colspan" || attr === "rowspan" || attr === "width" || attr === "height") && !/^\d{1,4}$/.test(value)) {
        continue;
      }
      if (attr === "target") value = "_blank";
      safeAttrs.push(`${attr}="${value.replace(/"/g, "&quot;")}"`);
    }
    if (name === "img" && !hasSrc) return "";
    if (name === "a" && (externalLink || safeAttrs.some((a) => a.startsWith("target=")))) {
      safeAttrs.push(`rel="noopener noreferrer"`);
    }
    return `<${name}${safeAttrs.length ? ` ${safeAttrs.join(" ")}` : ""}>`;
  });

  // Anything that still looks like markup but is not a rebuilt allowlisted tag becomes text.
  const allowed = Array.from(ALLOWED_TAGS).join("|");
  html = html.replace(new RegExp(`<(?!\\/?(?:${allowed})(?:\\s|>))`, "gi"), "&lt;");

  return html.trim();
}

/** Plain-text fallback when body is not HTML. */
export function cmsBodyToSafeHtml(body: string): string {
  const trimmed = body.trim();
  if (!trimmed) return "";
  if (/<[a-z][\s\S]*>/i.test(trimmed)) {
    return sanitizeCmsHtml(trimmed);
  }
  return trimmed
    .split(/\n{2,}/)
    .map((para) => `<p>${escapeText(para).replace(/\n/g, "<br/>")}</p>`)
    .join("");
}

/** Plain text for meta descriptions / previews from a (possibly HTML) body. */
export function htmlToPlainText(body: string, maxLength?: number): string {
  const text = decodeEntities(
    body
      .replace(DROP_WITH_CONTENT, " ")
      .replace(/<(br|\/p|\/li|\/h[2-4]|\/tr|\/div)\b[^>]*>/gi, " ")
      .replace(/<[^>]*>/g, "")
      .replace(/&nbsp;/gi, " ")
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">")
      .replace(/&quot;/gi, '"'),
  )
    .replace(/\s+/g, " ")
    .trim();
  if (!maxLength || text.length <= maxLength) return text;
  return `${text.slice(0, Math.max(0, maxLength - 1)).trimEnd()}…`;
}

function escapeText(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
