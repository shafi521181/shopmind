import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { CmsPageBridge } from "@/cms/CmsPageBridge";
import { cmsSeoToMetadata } from "@/cms/PageRenderer";
import {
  resolvePublishedCmsPage,
  resolveSeoRedirect,
} from "@/services/cms-page";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const resolved = await resolvePublishedCmsPage(slug);
  if (!resolved.page) return { title: "Page not found" };
  return cmsSeoToMetadata(resolved.seo, {
    title: resolved.page.title,
    description: resolved.page.seo_description ?? "",
  });
}

function CustomCmsNotFound({ slug }: { slug: string }): never {
  void slug;
  notFound();
}

export default async function DynamicCmsPage({ params }: Props) {
  const { slug } = await params;

  const redir = await resolveSeoRedirect(`/${slug}`);
  if (redir?.to_path) {
    redirect(redir.to_path);
  }

  const resolved = await resolvePublishedCmsPage(slug);
  if (resolved.source !== "cms" || !resolved.page) {
    CustomCmsNotFound({ slug });
  }

  return (
    <CmsPageBridge
      slug={slug}
      loadArticles
      fallback={null}
    />
  );
}
