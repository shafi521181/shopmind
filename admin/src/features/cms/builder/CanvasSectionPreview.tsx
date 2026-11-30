import type { CmsSection } from "@/services/cms";

type Props = {
  section: CmsSection;
  selected: boolean;
  onSelect: () => void;
};

function text(content: Record<string, unknown> | undefined, key: string): string {
  const v = content?.[key];
  return typeof v === "string" ? v : "";
}

function imageOf(content: Record<string, unknown> | undefined): string | null {
  if (!content) return null;
  if (typeof content.imageUrl === "string" && content.imageUrl) return content.imageUrl;
  const media = content.media as { url?: unknown } | undefined;
  if (media && typeof media.url === "string" && media.url) return media.url;
  const slides = Array.isArray(content.slides) ? (content.slides as Array<Record<string, unknown>>) : [];
  if (slides[0] && typeof slides[0].imageUrl === "string" && slides[0].imageUrl) {
    return slides[0].imageUrl;
  }
  return null;
}

export function CanvasSectionPreview({ section, selected, onSelect }: Props) {
  const content = section.content ?? {};
  const headline =
    text(content, "headline") ||
    text(content, "title") ||
    text(content, "message") ||
    section.key;
  const eyebrow = text(content, "eyebrow");
  const body = text(content, "body") || text(content, "subheadline");
  const img = imageOf(content);
  const cta =
    content.cta && typeof content.cta === "object"
      ? (content.cta as { label?: string; href?: string })
      : null;
  const disabled = section.is_enabled === false;
  const styleBg =
    section.style && typeof section.style === "object"
      ? String((section.style as Record<string, unknown>).background ?? "")
      : "";
  const bgColor =
    styleBg === "dark"
      ? "#191A23"
      : styleBg === "muted"
        ? "#F3F2EE"
        : "#FAF9F6";
  const fgColor = styleBg === "dark" ? "#FFFFFF" : "#171717";

  return (
    <button
      type="button"
      onClick={onSelect}
      data-section-key={section.key}
      className={`group relative w-full rounded-lg border text-left transition ${
        selected
          ? "border-[var(--color-ai-violet)] ring-2 ring-[var(--color-ai-violet)]/30"
          : "border-[var(--color-border)] hover:border-[var(--color-ai-violet)]/50"
      } ${disabled ? "opacity-45" : ""}`}
      style={{ background: bgColor, color: fgColor }}
    >
      <div className="flex items-center justify-between border-b border-black/10 px-3 py-1.5 text-[10px] uppercase tracking-wider opacity-75">
        <span>
          {section.type}
          {section.layout_variant ? ` · ${section.layout_variant}` : ""}
          {section.data_source && typeof section.data_source.type === "string"
            ? ` · source:${section.data_source.type}`
            : ""}
          {section.global_section_id ? " · global" : ""}
        </span>
        <span>
          {disabled ? "Hidden" : "Visible"}
          {section.visibility?.mobile === false ? " · no-mobile" : ""}
          {section.visibility?.desktop === false ? " · no-desktop" : ""}
        </span>
      </div>
      <div className="grid gap-3 px-4 py-4 sm:grid-cols-[1fr_auto]">
        <div className="space-y-1.5">
          <div className="text-[11px] font-semibold tracking-widest uppercase text-[#5634D9]">
            {eyebrow || section.key}
          </div>
          <div className="text-base font-semibold leading-tight">{headline || "Untitled section"}</div>
          {body ? <p className="line-clamp-2 text-xs opacity-75">{body}</p> : null}
          {cta?.label ? (
            <span className="mt-1 inline-block rounded-full border border-current/25 px-3 py-0.5 text-[11px] font-semibold">
              {cta.label} → {cta.href ?? "/"}
            </span>
          ) : null}
          {Array.isArray(content.items) && content.items.length > 0 ? (
            <div className="grid gap-1.5 pt-1 sm:grid-cols-3">
              {(content.items as Array<Record<string, unknown>>).slice(0, 3).map((item, i) => (
                <div key={i} className="rounded bg-white/80 p-1.5 text-[11px] text-neutral-800 shadow-xs">
                  {String(item.title ?? item.q ?? item.label ?? item.name ?? `Item ${i + 1}`)}
                </div>
              ))}
            </div>
          ) : null}
          {Array.isArray(content.slides) && content.slides.length > 0 ? (
            <p className="text-[11px] opacity-75">{content.slides.length} slide(s) configured</p>
          ) : null}
        </div>
        {img ? (
          <img
            src={img}
            alt=""
            className="h-20 w-28 rounded-md border border-black/10 object-cover"
          />
        ) : null}
      </div>
    </button>
  );
}
