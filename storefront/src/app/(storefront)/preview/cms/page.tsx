import type { Metadata } from "next";
import { PageRenderer } from "@/cms/PageRenderer";
import { resolveCmsArticles, resolveCmsPreview } from "@/services/cms-page";
import { ApiError } from "@/lib/api-client";

export const metadata: Metadata = {
  title: "CMS Preview",
  robots: { index: false, follow: false },
};

type Props = {
  searchParams: Promise<{ token?: string }>;
};

/**
 * Secure draft preview — requires Checkpoint C preview token.
 * Never indexed. Does not affect published routes.
 */
export default async function CmsPreviewPage({ searchParams }: Props) {
  const { token } = await searchParams;
  if (!token || token.length < 20) {
    return (
      <main className="mx-auto max-w-xl px-margin-sm py-space-xl">
        <h1 className="font-headline-lg text-headline-lg">Preview unavailable</h1>
        <p className="mt-2 text-on-surface-variant">A valid preview token is required.</p>
      </main>
    );
  }

  try {
    const resolved = await resolveCmsPreview(token);
    const locale = (resolved.page?.locale as "en" | "bn" | undefined) ?? "en";
    const articles = await resolveCmsArticles(locale);
    return <PageRenderer resolved={resolved} articles={articles} />;
  } catch (err) {
    const message =
      err instanceof ApiError ? err.message : "Preview token is invalid or expired.";
    return (
      <main className="mx-auto max-w-xl px-margin-sm py-space-xl">
        <h1 className="font-headline-lg text-headline-lg">Preview unavailable</h1>
        <p className="mt-2 text-on-surface-variant">{message}</p>
      </main>
    );
  }
}
