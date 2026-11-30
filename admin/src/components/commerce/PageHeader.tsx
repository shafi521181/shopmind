import { Breadcrumbs, type Crumb } from "@/components/ui/Breadcrumbs";

export type PageCrumb = { label: string; to?: string; path?: string };

export function PageHeader({
  crumbs,
  title,
  description,
  actions,
}: {
  crumbs: PageCrumb[];
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  const items: Crumb[] = crumbs.map((c) => ({
    label: c.label,
    path: c.path ?? c.to,
  }));

  return (
    <div className="flex flex-col gap-3">
      <Breadcrumbs items={items} />
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[var(--text-2xl)] font-bold tracking-tight text-[var(--color-text-primary)] md:text-[1.65rem]">
            {title}
          </h1>
          {description ? (
            <p className="mt-1 max-w-2xl text-sm text-muted">{description}</p>
          ) : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
    </div>
  );
}

/** Alias for M2 design-system naming */
export function AdminPageHeader(props: Parameters<typeof PageHeader>[0]) {
  return <PageHeader {...props} />;
}
