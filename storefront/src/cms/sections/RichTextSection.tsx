import type { SectionRendererProps } from "@/cms/section-registry";
import { contentArray, contentString } from "@/cms/section-utils";
import { cmsBodyToSafeHtml } from "@/lib/safe-html";

type Block = { heading?: string; body?: string };

export function RichTextSection({ section }: SectionRendererProps) {
  const content = section.content ?? {};
  const variant = section.layout_variant ?? "prose";
  const width =
    variant === "narrow" ? "max-w-2xl" : variant === "wide" ? "max-w-[1440px]" : "max-w-3xl";
  const headline = contentString(content, "headline");
  const body = contentString(content, "body");
  const blocks = contentArray<Block>(content, "blocks");
  const safeHtml = body ? cmsBodyToSafeHtml(body) : "";

  return (
    <section
      className="w-full px-margin-sm py-space-xl lg:px-margin"
      data-cms-section={section.key}
      data-layout={variant}
    >
      <div className={`mx-auto ${width} space-y-space-md`}>
        {headline ? <h2 className="font-headline-lg text-headline-lg text-on-surface">{headline}</h2> : null}
        {safeHtml ? (
          <div
            className="prose prose-neutral max-w-none space-y-space-sm font-body-lg text-body-lg leading-relaxed text-on-surface-variant [&_a]:text-primary"
            dangerouslySetInnerHTML={{ __html: safeHtml }}
          />
        ) : blocks.length > 0 ? (
          <div className="space-y-space-md">
            {blocks.map((b, i) => (
              <div key={i} className="space-y-1">
                {b.heading ? (
                  <h3 className="font-headline-md text-headline-md text-on-surface">{b.heading}</h3>
                ) : null}
                {b.body ? (
                  <p className="font-body-lg text-body-lg text-on-surface-variant">{b.body}</p>
                ) : null}
              </div>
            ))}
          </div>
        ) : (
          <p className="font-body-md text-body-md text-on-surface-variant">No content.</p>
        )}
      </div>
    </section>
  );
}
