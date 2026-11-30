import type { SectionRendererProps } from "@/cms/section-registry";
import { contentArray, contentString } from "@/cms/section-utils";
import { Ms } from "@/cms/sections/Ms";

type Item = { title?: string; body?: string; icon?: string; eyebrow?: string };

export function FeatureGridSection({ section }: SectionRendererProps) {
  const content = section.content ?? {};
  const variant = section.layout_variant ?? "three_up";
  const cols =
    variant === "two_up" ? "md:grid-cols-2" : variant === "four_up" ? "md:grid-cols-2 lg:grid-cols-4" : "md:grid-cols-3";
  const headline = contentString(content, "headline");
  const items = contentArray<Item>(content, "items");

  return (
    <section
      className="w-full bg-surface-container-low px-margin-sm py-space-xl lg:px-margin"
      data-cms-section={section.key}
      data-layout={variant}
      id={section.key}
    >
      <div className="mx-auto max-w-[1440px] space-y-space-lg">
        {headline ? (
          <div className="max-w-2xl">
            <h2 className="font-headline-lg text-headline-lg text-on-surface">{headline}</h2>
          </div>
        ) : null}
        {items.length === 0 ? (
          <p className="font-body-md text-body-md text-on-surface-variant">No features configured.</p>
        ) : (
          <div className={`grid grid-cols-1 gap-space-lg ${cols}`}>
            {items.map((item, i) => (
              <div
                key={`${item.title ?? "item"}-${i}`}
                className="flex flex-col space-y-space-md rounded-xl bg-surface-container-lowest p-space-xl shadow-sm"
              >
                {item.icon ? (
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-fixed text-primary">
                    <Ms name={item.icon} className="text-[22px]" />
                  </div>
                ) : null}
                {item.eyebrow ? (
                  <span className="font-label-sm text-label-sm font-semibold tracking-widest text-on-surface-variant uppercase">
                    {item.eyebrow}
                  </span>
                ) : null}
                {item.title ? (
                  <h3 className="font-headline-md text-headline-md text-on-surface">{item.title}</h3>
                ) : null}
                {item.body ? (
                  <p className="font-body-md text-body-md leading-relaxed text-on-surface-variant">{item.body}</p>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
