import { PageRenderer } from "@/cms/PageRenderer";
import { resolvePublishedCmsPage } from "@/services/cms-page";

/**
 * Optional published CMS editorial band for commerce pages.
 * Never replaces catalog/PDP transactional UI — render above or below only.
 */
export async function CmsEditorialBand({
  slug,
  placement = "above",
}: {
  slug: string;
  placement?: "above" | "below";
}) {
  const resolved = await resolvePublishedCmsPage(slug);
  if (resolved.source !== "cms" || resolved.sections.length === 0) {
    return null;
  }

  return (
    <div data-cms-editorial={slug} data-placement={placement} className="w-full">
      <PageRenderer resolved={resolved} className="w-full bg-surface" />
    </div>
  );
}
