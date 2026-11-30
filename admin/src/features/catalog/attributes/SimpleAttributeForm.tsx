import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import type { CatalogAttribute, CatalogAttributeGroup, Translations } from "@/services/catalog";
import {
  ATTRIBUTE_KINDS,
  kindOf,
  kindPayload,
  translationsPayload,
  type AttributeKind,
} from "@/features/catalog/attributes/attributeKinds";

export type SimpleAttributePayload = {
  name: string;
  name_translations: Translations | null;
  type: string;
  input_type: string;
  attribute_group_id: number | null;
  is_variant_axis: boolean;
  is_filterable: boolean;
  is_active: boolean;
};

/**
 * Name, type and optional group, plus a collapsed "More settings" area.
 * Values are managed on their own page, not in this form.
 */
export function SimpleAttributeForm({
  mode,
  initial,
  groups,
  existingNames,
  busy = false,
  serverError,
  onSubmit,
  onCancel,
  onDelete,
}: {
  mode: "create" | "edit";
  initial?: CatalogAttribute | null;
  groups: CatalogAttributeGroup[];
  /** Names already loaded in the list, for instant duplicate feedback (the API re-checks). */
  existingNames: Array<{ id: number; name: string }>;
  busy?: boolean;
  serverError?: string | null;
  onSubmit: (payload: SimpleAttributePayload) => Promise<boolean | void> | boolean | void;
  onCancel?: () => void;
  onDelete?: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [nameBn, setNameBn] = useState(initial?.name_translations?.bn ?? "");
  const [kind, setKind] = useState<AttributeKind>(initial ? kindOf(initial) : "options");
  const [groupId, setGroupId] = useState(initial?.attribute_group_id ? String(initial.attribute_group_id) : "");
  const [isVariantAxis, setIsVariantAxis] = useState(initial ? Boolean(initial.is_variant_axis) : true);
  const [isFilterable, setIsFilterable] = useState(initial ? initial.is_filterable !== false : true);
  const [isActive, setIsActive] = useState(initial?.is_active !== false);
  const [error, setError] = useState<string | null>(null);

  const hint = ATTRIBUTE_KINDS.find((k) => k.id === kind)?.hint;
  const kindLocked = mode === "edit" && (initial?.product_values_count ?? 0) > 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Attribute name is required.");
      return;
    }
    const clash = existingNames.find((n) => n.id !== initial?.id && n.name.trim().toLowerCase() === trimmed.toLowerCase());
    if (clash) {
      setError(`An attribute named “${clash.name}” already exists.`);
      return;
    }
    setError(null);
    const saved = await onSubmit({
      name: trimmed,
      name_translations: translationsPayload(nameBn),
      ...kindPayload(kind),
      attribute_group_id: groupId ? Number(groupId) : null,
      is_variant_axis: kind === "options" && isVariantAxis,
      is_filterable: isFilterable,
      is_active: isActive,
    });
    if (saved !== false && mode === "create") {
      setName("");
      setNameBn("");
      setGroupId("");
    }
  }

  const shownError = error ?? serverError ?? null;

  return (
    <form className="space-y-3" onSubmit={(e) => void handleSubmit(e)} noValidate>
      {shownError ? (
        <p role="alert" className="rounded-[var(--radius-md)] bg-red-50 px-3 py-2 text-xs text-red-700">
          {shownError}
        </p>
      ) : null}
      <Input
        label="Attribute name *"
        placeholder="e.g. Material"
        value={name}
        autoComplete="off"
        maxLength={255}
        aria-invalid={Boolean(error)}
        onChange={(e) => {
          setName(e.target.value);
          if (error) setError(null);
        }}
      />
      <div>
        <Select label="Attribute type" value={kind} disabled={kindLocked} onChange={(e) => setKind(e.target.value as AttributeKind)}>
          {ATTRIBUTE_KINDS.map((k) => (
            <option key={k.id} value={k.id}>
              {k.label}
            </option>
          ))}
        </Select>
        <p className="mt-1 text-xs text-muted">
          {kindLocked ? "Type can't change while products use this attribute." : hint}
        </p>
      </div>
      {kind === "options" ? (
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-0.5" checked={isVariantAxis} onChange={(e) => setIsVariantAxis(e.target.checked)} />
          <span>
            Use for product variants
            <span className="block text-xs text-muted">Shows this attribute in the product editor's variant generator.</span>
          </span>
        </label>
      ) : null}
      <Select label="Group (optional)" value={groupId} onChange={(e) => setGroupId(e.target.value)}>
        <option value="">No group</option>
        {groups.map((g) => (
          <option key={g.id} value={String(g.id)}>
            {g.name}
          </option>
        ))}
      </Select>

      <details className="rounded-[var(--radius-md)] border border-[var(--color-border)] px-3 py-2 text-sm">
        <summary className="cursor-pointer font-medium">More settings</summary>
        <div className="mt-3 space-y-3">
          <Input
            label="Name in Bangla (বাংলা)"
            lang="bn"
            placeholder="ঐচ্ছিক"
            value={nameBn}
            maxLength={255}
            onChange={(e) => setNameBn(e.target.value)}
            hint="Optional. English is used when no Bangla name is set."
          />
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={isFilterable} onChange={(e) => setIsFilterable(e.target.checked)} />
            Show as a storefront filter
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
            Active (available in the product editor)
          </label>
        </div>
      </details>

      <div className="flex flex-wrap items-center gap-2 pt-1">
        <Button type="submit" disabled={busy}>
          {busy ? "Saving…" : mode === "create" ? "Save attribute" : "Save changes"}
        </Button>
        {onCancel ? (
          <Button variant="ghost" onClick={onCancel} disabled={busy}>
            Cancel
          </Button>
        ) : null}
        {onDelete ? (
          <Button variant="ghost" className="ml-auto text-[var(--color-danger)]" onClick={onDelete} disabled={busy}>
            Delete
          </Button>
        ) : null}
      </div>
    </form>
  );
}
