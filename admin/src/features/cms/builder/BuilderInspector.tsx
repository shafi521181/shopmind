import { useState } from "react";
import { SchemaDrivenSectionForm, type ImageTarget } from "@/features/cms/SchemaDrivenSectionForm";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import type { CmsGlobalSection, CmsSection, CmsSectionSchema } from "@/services/cms";

type Props = {
  section: CmsSection | null;
  schema: CmsSectionSchema | null;
  globals: CmsGlobalSection[];
  canManage: boolean;
  onChange: (patch: Partial<CmsSection>) => void;
  onOpenMedia: (target: ImageTarget) => void;
  onAttachGlobal: (globalId: number) => void;
  onDetachGlobal: (section: CmsSection) => void;
};

export function BuilderInspector({
  section,
  schema,
  globals,
  canManage,
  onChange,
  onOpenMedia,
  onAttachGlobal,
  onDetachGlobal,
}: Props) {
  const [globalId, setGlobalId] = useState<string>(() => (globals[0] ? String(globals[0].id) : ""));

  if (!section) {
    return (
      <aside className="flex h-full w-84 shrink-0 flex-col border-l border-[var(--color-border)] bg-[var(--color-surface)] p-4 text-sm text-[var(--color-ink-muted)]">
        Select a section to edit its properties.
      </aside>
    );
  }

  const visibility = section.visibility ?? { desktop: true, mobile: true };
  const chosenGlobal = globalId || (globals[0] ? String(globals[0].id) : "");

  return (
    <aside className="flex h-full w-84 shrink-0 flex-col border-l border-[var(--color-border)] bg-[var(--color-surface)]">
      <div className="border-b border-[var(--color-border)] p-3">
        <div className="text-xs font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
          Properties
        </div>
        <div className="mt-1 truncate text-sm font-medium">
          {section.key} · {section.type}
        </div>
      </div>
      <div className="min-h-0 flex-1 space-y-4 overflow-auto p-3">
        <label className="block text-sm">
          <span className="mb-1 block text-[var(--color-ink-muted)]">Section key</span>
          <Input value={section.key} disabled className="opacity-70" />
        </label>

        <div className="space-y-2 rounded-md border border-[var(--color-border)] p-3">
          <div className="text-xs font-semibold uppercase text-[var(--color-ink-muted)]">Visibility</div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              disabled={!canManage}
              checked={section.is_enabled !== false}
              onChange={(e) => onChange({ is_enabled: e.target.checked })}
            />
            Enabled on page
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              disabled={!canManage}
              checked={visibility.desktop !== false}
              onChange={(e) =>
                onChange({
                  visibility: { ...visibility, desktop: e.target.checked },
                })
              }
            />
            Desktop
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              disabled={!canManage}
              checked={visibility.mobile !== false}
              onChange={(e) =>
                onChange({
                  visibility: { ...visibility, mobile: e.target.checked },
                })
              }
            />
            Mobile
          </label>
        </div>

        {canManage ? (
          <SchemaDrivenSectionForm
            schema={schema}
            content={section.content ?? {}}
            layoutVariant={section.layout_variant ?? ""}
            style={section.style}
            dataSource={section.data_source}
            onContentChange={(content) => onChange({ content })}
            onLayoutVariantChange={(layout_variant) => onChange({ layout_variant })}
            onStyleChange={(style) => onChange({ style })}
            onDataSourceChange={(data_source) => onChange({ data_source })}
            onPickImage={onOpenMedia}
          />
        ) : null}

        {canManage ? (
          <div className="space-y-2 rounded-md border border-[var(--color-border)] p-3">
            <Button variant="secondary" className="w-full" onClick={() => onOpenMedia({ kind: "top" })}>
              Choose section image
            </Button>
            {section.global_section_id ? (
              <Button
                variant="secondary"
                className="w-full"
                onClick={() => onDetachGlobal(section)}
              >
                Detach global (local copy)
              </Button>
            ) : globals.length > 0 ? (
              <div className="space-y-2 pt-1">
                <Select
                  label="Attach global section"
                  value={chosenGlobal}
                  onChange={(e) => setGlobalId(e.target.value)}
                >
                  {globals.map((g) => (
                    <option key={g.id} value={String(g.id)}>
                      {g.key} ({g.type})
                    </option>
                  ))}
                </Select>
                <Button
                  variant="secondary"
                  className="w-full"
                  disabled={!chosenGlobal}
                  onClick={() => onAttachGlobal(Number(chosenGlobal))}
                >
                  Attach global to page
                </Button>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </aside>
  );
}
