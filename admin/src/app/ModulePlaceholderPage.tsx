import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { EmptyState } from "@/components/ui/EmptyState";

export function ModulePlaceholderPage({
  title,
  group,
  description,
}: {
  title: string;
  group: string;
  description: string;
}) {
  return (
    <div className="flex flex-col gap-4">
      <Breadcrumbs
        items={[
          { label: "Overview", path: "/" },
          { label: group },
          { label: title },
        ]}
      />
      <div>
        <h1 className="text-2xl font-semibold">{title}</h1>
        <p className="mt-1 text-sm text-muted">{description}</p>
      </div>
      <EmptyState
        title="Module shell ready"
        description="Phase 23 delivers the admin foundation. Domain screens will mount here without replacing backend authorization."
      />
    </div>
  );
}
