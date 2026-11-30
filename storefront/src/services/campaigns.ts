import {
  fixtureCampaigns,
  resolveCampaignStatus,
} from "@/data/fixtures/campaigns";
import { getProductsByIds } from "@/services/catalog";
import type { Campaign } from "@/types/content";
import type { Product } from "@/types/catalog";

export function listCampaigns(): Campaign[] {
  return fixtureCampaigns.map((c) => ({
    ...c,
    status: resolveCampaignStatus(c),
  }));
}

export function getCampaignBySlug(slug: string): Campaign | null {
  const campaign = fixtureCampaigns.find((c) => c.slug === slug);
  if (!campaign) return null;
  return { ...campaign, status: resolveCampaignStatus(campaign) };
}

export async function getCampaignProducts(campaign: Campaign): Promise<Product[]> {
  return getProductsByIds(campaign.productIds);
}
