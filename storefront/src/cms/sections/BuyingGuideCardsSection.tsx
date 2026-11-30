import Link from "next/link";
import type { SectionRendererProps } from "@/cms/section-registry";
import { contentArray, contentString } from "@/cms/section-utils";
import { resolveCmsArticles } from "@/services/cms-page";
import type { CmsLocale } from "@/types/cms";

type Item = { title?: string; body?: string; href?: string };

export async function BuyingGuideCardsSection({ section, locale }: SectionRendererProps) {
  const content = section.content ?? {};
  const headline = contentString(content, "headline") || "Buying guides";
  const sourceType = typeof section.data_source?.type === "string" ? section.data_source.type : "";
  let items = contentArray<Item>(content, "items");

  if (items.length === 0 && sourceType === "buying_guides") {
    const articles = await resolveCmsArticles((locale as CmsLocale | undefined) ?? "en", {
      type: "buying_guide",
    });
    items = articles.slice(0, 6).map((a) => ({
      title: a.title,
      body: a.excerpt ?? undefined,
      href: `/journal/${a.slug}`,
    }));
  }

  return (
    <section
      className="w-full bg-surface-container-low px-margin-sm py-space-xl lg:px-margin"
      data-cms-section={section.key}
    >
      <div className="mx-auto max-w-[1440px] space-y-space-lg">
        <h2 className="font-headline-lg text-headline-lg text-on-surface">{headline}</h2>
        {items.length === 0 ? (
          <p className="font-body-md text-body-md text-on-surface-variant">No buying guides configured.</p>
        ) : (
          <div className="grid grid-cols-1 gap-space-md md:grid-cols-3">
            {items.map((item, i) => (
              <div
                key={`${item.title ?? i}`}
                className="rounded-xl bg-surface-container-lowest p-space-lg shadow-sm"
              >
                <h3 className="font-headline-md text-headline-md text-on-surface">{item.title}</h3>
                {item.body ? (
                  <p className="mt-2 font-body-md text-body-md text-on-surface-variant">{item.body}</p>
                ) : null}
                {item.href ? (
                  <Link href={item.href} className="mt-3 inline-block font-label-md text-label-md text-primary">
                    Open guide
                  </Link>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
