import { Link } from "react-router-dom";

export type Crumb = { label: string; path?: string };

export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="text-sm text-muted">
      <ol className="flex flex-wrap items-center gap-1.5">
        {items.map((item, index) => {
          const last = index === items.length - 1;
          return (
            <li key={`${item.label}-${index}`} className="flex items-center gap-1.5">
              {index > 0 ? <span aria-hidden>/</span> : null}
              {item.path && !last ? (
                <Link className="hover:text-[var(--color-ai-violet)]" to={item.path}>
                  {item.label}
                </Link>
              ) : (
                <span className={last ? "font-medium text-[var(--color-charcoal)]" : ""}>
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
