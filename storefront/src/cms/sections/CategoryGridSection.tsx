import Image from "next/image";
import Link from "next/link";
import type { SectionRendererProps } from "@/cms/section-registry";
import { resolveCategoriesForSection } from "@/cms/commerce-data";
import { contentString } from "@/cms/section-utils";
import { EmptyState } from "@/components/ui/EmptyState";
import { cn } from "@/lib/cn";
import { apiAssetUrl } from "@/lib/mappers/catalog";

function categoryImage(path?: string | null): string {
  return apiAssetUrl(path) || "/placeholders/product.svg";
}

export async function CategoryGridSection({ section }: SectionRendererProps) {
  const content = section.content ?? {};
  const headline = contentString(content, "headline") || "Explore What You Love";
  const subtitle = contentString(content, "subtitle");
  const variant = section.layout_variant ?? "bento";
  const categories = await resolveCategoriesForSection(section);
  const tiles = categories.slice(0, 8);

  return (
    <section
      className="w-full bg-surface py-10 md:py-16"
      data-cms-section={section.key}
      data-layout={variant}
      aria-labelledby={`cms-cat-${section.key}`}
    >
      <div className="container-shop">
        <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <h2
              id={`cms-cat-${section.key}`}
              className="typo-editorial text-[length:var(--text-headline-xl)] tracking-[-0.02em] text-charcoal"
            >
              {headline}
            </h2>
            {subtitle ? (
              <p className="mt-2 max-w-md text-[length:var(--text-body-md)] text-muted">{subtitle}</p>
            ) : null}
          </div>
        </div>

        {tiles.length === 0 ? (
          <EmptyState title="Categories unavailable" description="Connect catalog categories to populate this section." />
        ) : (
          <div
            className={cn(
              variant === "bento"
                ? "grid auto-rows-[260px] grid-cols-1 gap-6 md:auto-rows-[300px] md:grid-cols-3 lg:grid-cols-4"
                : "grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5",
            )}
          >
            {tiles.map((category, index) => {
              const featured = variant === "bento" && index === 0;
              return (
                <Link
                  key={category.id}
                  href={`/categories/${category.slug}`}
                  className={cn(
                    "group relative flex flex-col justify-end overflow-hidden rounded-2xl bg-surface-container p-6 shadow-[var(--shadow-soft)] transition-all duration-500 hover:shadow-[var(--shadow-md)]",
                    featured && "md:col-span-2 md:row-span-2 p-8",
                  )}
                >
                  <div className="absolute inset-0">
                    <Image
                      src={categoryImage(category.imageUrl)}
                      alt={category.imageAlt || category.title}
                      fill
                      sizes={featured ? "(max-width: 768px) 100vw, 50vw" : "(max-width: 768px) 50vw, 20vw"}
                      className="object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent" />
                  </div>
                  <div className="relative z-10 text-white">
                    <h3 className="font-semibold tracking-tight">{category.title}</h3>
                    {category.description ? (
                      <p className="mt-1 line-clamp-2 text-sm text-white/80">{category.description}</p>
                    ) : null}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
