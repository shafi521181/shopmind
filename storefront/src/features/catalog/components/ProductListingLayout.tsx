import type { ReactNode } from "react";
import { PageBreadcrumbs } from "@/components/layout/PageBreadcrumbs";
import type { BreadcrumbItem } from "@/components/commerce/Breadcrumb";
import { cn } from "@/lib/cn";

/**
 * Listing chrome — compact for category/brand; shop can inject Design editorial slots.
 */
export function ProductListingLayout({
  breadcrumbs,
  title,
  description,
  toolbar,
  filters,
  mobileFiltersControl,
  chips,
  ai,
  children,
  footer,
  fixtureBanner,
  className,
  variant = "compact",
  hero,
  pillars,
  trust,
  afterGrid,
  hideDefaultHeader = false,
  hideBreadcrumbs = false,
}: {
  breadcrumbs: BreadcrumbItem[];
  title: string;
  description?: string;
  toolbar?: ReactNode;
  filters?: ReactNode;
  mobileFiltersControl?: ReactNode;
  chips?: ReactNode;
  ai?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  fixtureBanner?: boolean;
  className?: string;
  variant?: "compact" | "atelier";
  hero?: ReactNode;
  pillars?: ReactNode;
  trust?: ReactNode;
  afterGrid?: ReactNode;
  hideDefaultHeader?: boolean;
  hideBreadcrumbs?: boolean;
}) {
  const atelier = variant === "atelier";

  return (
    <>
      {!hideBreadcrumbs ? <PageBreadcrumbs items={breadcrumbs} /> : null}
      {fixtureBanner ? (
        <div className="bg-soft-violet/60 text-center text-[length:var(--text-label-md)] text-ai-violet">
          <p className="container-shop py-2">
            Catalog fixtures active — filters run on demo data, not live inventory APIs.
          </p>
        </div>
      ) : null}

      {hero}
      {pillars}
      {ai ? (atelier ? ai : <div className="container-shop mb-6">{ai}</div>) : null}

      <div className={cn(atelier ? "pb-10" : "container-shop pb-16", className)}>
        <div className={cn(atelier && "container-shop")}>
          {!hideDefaultHeader ? (
            <header className="mb-6 max-w-3xl">
              <h1 className="typo-editorial text-[length:var(--text-headline-lg)] md:text-[length:var(--text-headline-xl)]">
                {title}
              </h1>
              {description ? (
                <p className="mt-2 text-[length:var(--text-body-lg)] text-gray">{description}</p>
              ) : null}
            </header>
          ) : null}

          <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            {mobileFiltersControl}
            {toolbar}
          </div>

          {chips ? <div className="mb-4">{chips}</div> : null}

          <div
            className={cn(
              "grid items-start gap-6 lg:gap-8",
              atelier
                ? "lg:grid-cols-12"
                : "lg:grid-cols-[16rem_minmax(0,1fr)]",
            )}
          >
            <div
              className={cn(
                "hidden lg:block",
                atelier &&
                  "lg:col-span-3 lg:sticky lg:top-28 lg:rounded-2xl lg:bg-white lg:p-6 lg:shadow-[var(--shadow-soft)]",
              )}
            >
              {filters}
            </div>
            <div className={cn(atelier ? "lg:col-span-9" : undefined)}>
              {children}
              {afterGrid}
              {footer}
            </div>
          </div>
        </div>
      </div>

      {trust}
    </>
  );
}
