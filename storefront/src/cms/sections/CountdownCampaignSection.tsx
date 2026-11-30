import Link from "next/link";
import type { SectionRendererProps } from "@/cms/section-registry";
import { resolveActiveCampaigns } from "@/cms/commerce-data";
import { contentString } from "@/cms/section-utils";
import { CountdownTimer } from "@/cms/sections/CountdownTimer";

export async function CountdownCampaignSection({ section }: SectionRendererProps) {
  const content = section.content ?? {};
  const headline = contentString(content, "headline") || "Ends soon";
  const campaigns = await resolveActiveCampaigns(false);
  const campaign = campaigns.find((c) => c.ends_at) ?? campaigns[0];

  if (!campaign?.ends_at) {
    return null;
  }

  const ends = new Date(campaign.ends_at);
  if (Number.isNaN(ends.getTime()) || ends.getTime() < Date.now()) {
    return null;
  }

  return (
    <section className="w-full bg-primary-container px-margin-sm py-6 lg:px-margin" data-cms-section={section.key}>
      <div className="container-shop flex flex-col items-start justify-between gap-3 md:flex-row md:items-center">
        <div>
          <h2 className="font-headline-md text-headline-md text-on-primary-container">{headline}</h2>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-on-primary-container/90">
            <span>{campaign.meta?.headline || campaign.name}</span>
            <span>·</span>
            <CountdownTimer endsAt={campaign.ends_at} />
          </p>
        </div>
        <Link
          href={campaign.meta?.cta_href || "/deals"}
          className="rounded-full bg-surface px-5 py-2 text-sm font-semibold text-on-surface"
        >
          {campaign.meta?.cta_label || "Shop now"}
        </Link>
      </div>
    </section>
  );
}
