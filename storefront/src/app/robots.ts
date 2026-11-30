import type { MetadataRoute } from "next";
import { env } from "@/config/env";
import { apiClient, type ApiData } from "@/lib/api-client";
import { ROBOTS_DISALLOW } from "@/lib/seo/indexing";

export { ROBOTS_DISALLOW };

export default async function robots(): Promise<MetadataRoute.Robots> {
  const base = env.appUrl.replace(/\/$/, "");
  let blockAll = false;
  let sitemapEnabled = true;

  try {
    const res = await apiClient<ApiData<{ robots_policy?: string; sitemap_enabled?: boolean }>>({
      path: "/cms/seo/settings",
      timeoutMs: 3_000,
    });
    if (res.data?.robots_policy && res.data.robots_policy.toLowerCase().includes("noindex")) {
      blockAll = true;
    }
    if (res.data?.sitemap_enabled === false) {
      sitemapEnabled = false;
    }
  } catch {
    // Default open robots on transient backend outage — still keep private disallows.
  }

  return {
    rules: [
      blockAll
        ? {
            userAgent: "*",
            disallow: "/",
          }
        : {
            userAgent: "*",
            allow: "/",
            disallow: [...ROBOTS_DISALLOW],
          },
    ],
    ...(sitemapEnabled ? { sitemap: `${base}/sitemap.xml` } : {}),
  };
}
