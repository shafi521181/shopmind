import Link from "next/link";
import type { SectionRendererProps } from "@/cms/section-registry";
import { contentString } from "@/cms/section-utils";

/**
 * CMS supplies labels only. Live order rows remain DOMAIN-owned.
 * Unsigned visitors see a sign-in CTA — never fabricated orders.
 */
export function HelpOrderRailSection({ section }: SectionRendererProps) {
  const content = section.content ?? {};
  const headline = contentString(content, "headline") || "Your recent orders";
  const subtitle =
    contentString(content, "subtitle") ||
    "Sign in to see order status — data comes from Orders, not CMS.";

  return (
    <section
      className="w-full px-margin-sm py-space-xl lg:px-margin"
      data-cms-section={section.key}
      data-cms-domain="orders"
    >
      <div className="mx-auto max-w-[1440px] space-y-space-md rounded-xl bg-surface-container-lowest p-space-xl shadow-sm">
        <div>
          <h2 className="font-headline-lg text-headline-lg text-on-surface">{headline}</h2>
          <p className="mt-1 font-body-md text-body-md text-on-surface-variant">{subtitle}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/login"
            className="rounded-full bg-on-surface px-6 py-2.5 font-label-md text-label-md font-semibold text-surface"
          >
            Sign in to view orders
          </Link>
          <Link
            href="/orders/track"
            className="rounded-full bg-surface-container px-6 py-2.5 font-label-md text-label-md font-semibold text-on-surface"
          >
            Track a package
          </Link>
        </div>
      </div>
    </section>
  );
}
