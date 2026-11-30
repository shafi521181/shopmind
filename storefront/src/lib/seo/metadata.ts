import type { Metadata } from "next";
import { absoluteUrl } from "@/lib/seo/urls";

export const NOINDEX: Metadata["robots"] = { index: false, follow: false };

type BuildArgs = {
  title: string;
  description?: string | null;
  /** Absolute or site-relative canonical path/URL */
  canonical?: string | null;
  image?: string | null;
  imageAlt?: string | null;
  noindex?: boolean;
  keywords?: string | null;
  type?: "website" | "article" | "product";
};

function resolveCanonical(canonical?: string | null): string | undefined {
  if (!canonical) return undefined;
  if (canonical.startsWith("http://") || canonical.startsWith("https://")) {
    return canonical;
  }
  return absoluteUrl(canonical);
}

function resolveImage(image?: string | null): string | undefined {
  if (!image) return undefined;
  if (image.startsWith("http://") || image.startsWith("https://")) return image;
  if (image.startsWith("/")) return absoluteUrl(image);
  return image;
}

/** Shared public-page metadata: title, description, canonical, Open Graph. */
export function buildPublicMetadata({
  title,
  description,
  canonical,
  image,
  imageAlt,
  noindex = false,
  keywords,
  type = "website",
}: BuildArgs): Metadata {
  const desc = description?.trim() || undefined;
  const canon = resolveCanonical(canonical);
  const img = resolveImage(image);

  return {
    title,
    description: desc,
    keywords: keywords || undefined,
    alternates: canon ? { canonical: canon } : undefined,
    robots: noindex ? NOINDEX : undefined,
    openGraph: {
      title,
      description: desc,
      type: type === "product" ? "website" : type,
      url: canon,
      ...(img
        ? {
            images: [
              {
                url: img,
                alt: imageAlt || title,
              },
            ],
          }
        : {}),
    },
    twitter: {
      card: img ? "summary_large_image" : "summary",
      title,
      description: desc,
      ...(img ? { images: [img] } : {}),
    },
  };
}
