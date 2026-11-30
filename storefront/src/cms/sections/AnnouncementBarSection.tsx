import Link from "next/link";
import type { SectionRendererProps } from "@/cms/section-registry";
import { asCta, contentString } from "@/cms/section-utils";

export function AnnouncementBarSection({ section }: SectionRendererProps) {
  const content = section.content ?? {};
  const message = contentString(content, "message") || contentString(content, "headline");
  const cta = asCta(content.cta);
  if (!message) return null;

  return (
    <section
      className="w-full bg-inverse px-margin-sm py-2.5 text-center text-sm text-white lg:px-margin"
      data-cms-section={section.key}
      role="status"
    >
      <span>{message}</span>
      {cta?.href && cta.label ? (
        <>
          {" "}
          <Link href={cta.href} className="font-semibold underline-offset-2 hover:underline">
            {cta.label}
          </Link>
        </>
      ) : null}
    </section>
  );
}
