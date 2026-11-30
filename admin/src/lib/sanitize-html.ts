/**
 * Client-side allowlist sanitizer for rich text authored in the admin.
 * Mirrors backend `App\Support\RichTextSanitizer`; the server remains the authority.
 */

const ALLOWED: Record<string, readonly string[]> = {
  p: [], br: [], hr: [], span: [], div: [],
  strong: [], b: [], em: [], i: [], u: [], s: [], sub: [], sup: [],
  h2: [], h3: [], h4: [],
  ul: [], ol: [], li: [],
  blockquote: [], code: [], pre: [],
  a: ["href", "title", "target", "rel"],
  img: ["src", "alt", "title", "width", "height"],
  figure: [], figcaption: [],
  table: [], thead: [], tbody: [], tfoot: [], tr: [],
  th: ["colspan", "rowspan", "scope"],
  td: ["colspan", "rowspan"],
};

const DROP_WITH_CONTENT = new Set([
  "script", "style", "iframe", "object", "embed", "link", "meta", "base",
  "form", "input", "button", "textarea", "select", "option", "svg", "math",
  "template", "noscript", "frame", "frameset", "applet", "audio", "video", "source",
]);

export function isSafeUrl(url: string, schemes: readonly string[]): boolean {
  const normalized = Array.from(url)
    .filter((ch) => ch.charCodeAt(0) > 0x20)
    .join("")
    .toLowerCase();
  if (!normalized) return false;
  if (normalized.startsWith("/") && !normalized.startsWith("//")) return true;
  if (normalized.startsWith("#")) return true;
  const match = /^([a-z][a-z0-9+.-]*):/.exec(normalized);
  return match ? schemes.includes(match[1]!) : false;
}

function cleanChildren(node: Node) {
  for (const child of Array.from(node.childNodes)) {
    if (child.nodeType === Node.COMMENT_NODE || child.nodeType === Node.PROCESSING_INSTRUCTION_NODE) {
      node.removeChild(child);
      continue;
    }
    if (child.nodeType !== Node.ELEMENT_NODE) continue;
    const el = child as Element;
    const tag = el.tagName.toLowerCase();
    if (DROP_WITH_CONTENT.has(tag)) {
      node.removeChild(el);
      continue;
    }
    cleanChildren(el);
    const allowed = ALLOWED[tag];
    if (!allowed) {
      while (el.firstChild) node.insertBefore(el.firstChild, el);
      node.removeChild(el);
      continue;
    }
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase();
      const value = attr.value.trim();
      if (!allowed.includes(name)) {
        el.removeAttribute(attr.name);
      } else if (name === "href" && !isSafeUrl(value, ["http", "https", "mailto", "tel"])) {
        el.removeAttribute(attr.name);
      } else if (name === "src" && !isSafeUrl(value, ["http", "https"])) {
        el.removeAttribute(attr.name);
      } else if (["width", "height", "colspan", "rowspan"].includes(name) && !/^\d+$/.test(value)) {
        el.removeAttribute(attr.name);
      }
    }
    if (tag === "a" && (el.hasAttribute("target") || el.hasAttribute("rel"))) {
      if (el.hasAttribute("target")) el.setAttribute("target", "_blank");
      el.setAttribute("rel", "noopener noreferrer");
    }
    if (tag === "img" && !el.hasAttribute("src")) {
      node.removeChild(el);
    }
  }
}

export function sanitizeRichText(html: string): string {
  if (!html || !html.trim()) return "";
  const doc = new DOMParser().parseFromString(`<div id="__rt_root">${html}</div>`, "text/html");
  const root = doc.getElementById("__rt_root");
  if (!root) return "";
  cleanChildren(root);
  return root.innerHTML.trim();
}

/** Visible text length (for counters / empty checks). */
export function richTextPlainLength(html: string): number {
  if (!html) return 0;
  const doc = new DOMParser().parseFromString(html, "text/html");
  return (doc.body.textContent ?? "").replace(/\s+/g, " ").trim().length;
}
