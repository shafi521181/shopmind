import type { SectionRendererProps } from "@/cms/section-registry";
import { contentArray } from "@/cms/section-utils";
import { Ms } from "@/cms/sections/Ms";

type Item = { title?: string; body?: string; icon?: string };

export function TrustStripSection({ section }: SectionRendererProps) {
  const items = contentArray<Item>(section.content, "items");
  const variant = section.layout_variant ?? "three_up";
  const cols = variant === "four_up" ? "md:grid-cols-4" : "md:grid-cols-3";

  return (
    <section
      className="w-full border-y border-surface-container-high bg-surface-container-lowest px-margin-sm py-space-lg lg:px-margin"
      data-cms-section={section.key}
      data-layout={variant}
    >
      <div className={`mx-auto grid max-w-[1440px] grid-cols-1 gap-space-md ${cols}`}>
        {items.length === 0 ? (
          <p className="font-body-md text-body-md text-on-surface-variant">Trust items not configured.</p>
        ) : (
          items.map((item, i) => (
            <div key={`${item.title ?? i}`} className="flex items-start gap-space-sm">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-container text-primary">
                <Ms name={item.icon || "verified"} className="text-[18px]" />
              </span>
              <div>
                <div className="font-label-lg text-label-lg font-semibold text-on-surface">{item.title}</div>
                {item.body ? (
                  <p className="font-body-sm text-body-sm text-on-surface-variant">{item.body}</p>
                ) : null}
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
