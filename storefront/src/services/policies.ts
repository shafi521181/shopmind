import { fixturePolicies } from "@/data/fixtures/policies";
import type { PolicyDocument } from "@/types/content";

export function listPolicies(): PolicyDocument[] {
  return fixturePolicies;
}

export function getPolicyBySlug(slug: string): PolicyDocument | null {
  return fixturePolicies.find((p) => p.slug === slug) ?? null;
}
