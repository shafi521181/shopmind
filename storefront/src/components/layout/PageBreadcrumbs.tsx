import { Breadcrumb, type BreadcrumbItem } from "@/components/commerce/Breadcrumb";
import { cn } from "@/lib/cn";

export function PageBreadcrumbs({
  items,
  className,
}: {
  items: BreadcrumbItem[];
  className?: string;
}) {
  if (items.length === 0) return null;

  return (
    <div className={cn("container-shop py-4", className)}>
      <Breadcrumb items={items} />
    </div>
  );
}
