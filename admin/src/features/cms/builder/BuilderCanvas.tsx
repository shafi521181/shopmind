import { CanvasSectionPreview } from "@/features/cms/builder/CanvasSectionPreview";
import type { CmsSection } from "@/services/cms";

export type ViewportMode = "desktop" | "laptop" | "tablet" | "mobile";

const WIDTHS: Record<ViewportMode, number> = {
  desktop: 1440,
  laptop: 1280,
  tablet: 768,
  mobile: 390,
};

type Props = {
  sections: CmsSection[];
  selectedKey: string | null;
  viewport: ViewportMode;
  onSelect: (key: string) => void;
  saving?: boolean;
  livePreviewUrl?: string | null;
};

export function BuilderCanvas({
  sections,
  selectedKey,
  viewport,
  onSelect,
  saving,
  livePreviewUrl,
}: Props) {
  const width = WIDTHS[viewport];
  const ordered = [...sections].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-neutral-200/60">
      <div className="flex items-center justify-center gap-2 border-b border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs text-[var(--color-ink-muted)]">
        <span>
          Canvas · {viewport} ({width}px){livePreviewUrl ? " · Storefront Live Draft" : ""}
        </span>
        {saving ? <span className="text-[var(--color-ai-violet)]">Saving…</span> : null}
      </div>
      <div className="min-h-0 flex-1 overflow-auto p-4">
        <div
          className="mx-auto min-h-full overflow-hidden rounded-xl border border-black/10 bg-white shadow-sm"
          style={{ width: "100%", maxWidth: width }}
          onClick={(e) => {
            const target = e.target as HTMLElement;
            if (target.closest("a")) e.preventDefault();
          }}
        >
          {livePreviewUrl ? (
            <iframe
              src={livePreviewUrl}
              title="Storefront live draft preview"
              className="h-[calc(100vh-11rem)] w-full border-0"
            />
          ) : ordered.length === 0 ? (
            <div className="p-10 text-center text-sm text-neutral-500">
              No sections yet. Use Add section to start composing this page.
            </div>
          ) : (
            <div className="space-y-3 p-3">
              {ordered.map((section) => (
                <CanvasSectionPreview
                  key={String(section.id ?? section.key)}
                  section={section}
                  selected={selectedKey === section.key}
                  onSelect={() => onSelect(section.key)}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
