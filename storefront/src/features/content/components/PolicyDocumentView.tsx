import type { PolicyDocument } from "@/types/content";

export function PolicyDocumentView({ doc }: { doc: PolicyDocument }) {
  return (
    <article className="mx-auto max-w-3xl space-y-8">
      <header className="space-y-2">
        <p className="text-[length:var(--text-label-sm)] uppercase tracking-wide text-outline">
          Version {doc.version} · Published {new Date(doc.publishedAt).toLocaleDateString()}
        </p>
        <h1 className="typo-editorial text-[length:var(--text-headline-lg)]">{doc.title}</h1>
        <p className="text-[length:var(--text-body-md)] text-gray">{doc.summary}</p>
      </header>
      {doc.sections.map((section) => (
        <section key={section.id} id={section.id} className="space-y-2">
          <h2 className="text-[length:var(--text-headline-sm)] font-semibold">{section.heading}</h2>
          {section.paragraphs.map((p) => (
            <p key={p.slice(0, 24)} className="text-[length:var(--text-body-md)] text-gray">
              {p}
            </p>
          ))}
        </section>
      ))}
      <p className="text-[length:var(--text-label-sm)] text-outline">
        Publishing-ready fixture CMS document — replace via backend/CMS without changing the template.
      </p>
    </article>
  );
}
