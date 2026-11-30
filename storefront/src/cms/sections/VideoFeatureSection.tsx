import type { SectionRendererProps } from "@/cms/section-registry";
import { contentString } from "@/cms/section-utils";

function safeMediaUrl(value: unknown): string | null {
  if (!value || typeof value !== "object") return null;
  const url = (value as { url?: unknown }).url;
  if (typeof url !== "string") return null;
  if (!/^https?:\/\//i.test(url)) return null;
  return url;
}

export function VideoFeatureSection({ section }: SectionRendererProps) {
  const content = section.content ?? {};
  const headline = contentString(content, "headline");
  const url = safeMediaUrl(content.video) || (typeof content.video_url === "string" ? content.video_url : null);
  if (!url || !/^https?:\/\//i.test(url)) return null;

  return (
    <section className="w-full bg-surface py-10 md:py-16" data-cms-section={section.key}>
      <div className="container-shop">
        {headline ? (
          <h2 className="typo-editorial mb-6 text-[length:var(--text-headline-xl)] text-charcoal">{headline}</h2>
        ) : null}
        <div className="aspect-video overflow-hidden rounded-2xl bg-black">
          <video className="h-full w-full" controls preload="metadata" src={url}>
            <track kind="captions" />
          </video>
        </div>
      </div>
    </section>
  );
}
