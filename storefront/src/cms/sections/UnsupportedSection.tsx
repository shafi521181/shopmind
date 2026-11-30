import type { SectionRendererProps } from "@/cms/section-registry";

export function UnsupportedSection({ section, isPreview }: SectionRendererProps) {
  if (!isPreview) return null;
  return (
    <section
      className="w-full border border-dashed border-outline-variant bg-surface-container-low px-margin-sm py-space-md lg:px-margin"
      data-cms-section={section.key}
      data-cms-type={section.type}
      data-cms-unsupported="true"
    >
      <div className="mx-auto max-w-[1440px] font-body-md text-body-md text-on-surface-variant">
        Unsupported section type <code className="font-mono text-on-surface">{section.type}</code> (
        {section.key}). Not rendered on the public storefront.
      </div>
    </section>
  );
}
