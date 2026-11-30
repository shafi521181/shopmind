import { useMemo, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import type { CmsSectionSchema } from "@/services/cms";
import {
  isPublishableSectionType,
  SECTION_CATEGORIES,
} from "@/features/cms/builder/publishableSections";

type Props = {
  open: boolean;
  schemas: CmsSectionSchema[];
  onClose: () => void;
  onPick: (schema: CmsSectionSchema) => void;
};

export function SectionLibraryModal({ open, schemas, onClose, onPick }: Props) {
  const [q, setQ] = useState("");
  const rows = useMemo(() => {
    return schemas
      .filter((s) => isPublishableSectionType(s.type))
      .filter((s) => {
        const query = q.trim().toLowerCase();
        if (!query) return true;
        return (
          s.type.toLowerCase().includes(query) ||
          (s.display_name ?? "").toLowerCase().includes(query) ||
          (s.category ?? "").toLowerCase().includes(query)
        );
      });
  }, [schemas, q]);

  return (
    <Modal open={open} title="Add section" onClose={onClose}>
      <div className="space-y-3">
        <p className="text-sm text-[var(--color-ink-muted)]">
          Only section types with storefront renderers are listed. Deferred types cannot be added or
          published.
        </p>
        <Input placeholder="Search types" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="max-h-80 space-y-2 overflow-auto">
          {rows.map((schema) => (
            <div
              key={schema.type}
              className="flex items-center justify-between gap-3 rounded-md border border-[var(--color-border)] p-3"
            >
              <div>
                <div className="text-sm font-medium">{schema.display_name ?? schema.type}</div>
                <div className="text-xs text-[var(--color-ink-muted)]">
                  {SECTION_CATEGORIES[schema.type] ?? schema.category ?? "Section"} · {schema.type}
                </div>
              </div>
              <Button
                onClick={() => {
                  onPick(schema);
                  onClose();
                }}
              >
                Add
              </Button>
            </div>
          ))}
          {rows.length === 0 ? (
            <p className="text-sm text-[var(--color-ink-muted)]">No publishable types match.</p>
          ) : null}
        </div>
      </div>
    </Modal>
  );
}
