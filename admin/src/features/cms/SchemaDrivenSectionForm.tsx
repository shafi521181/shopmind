import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { AdminImageField } from "@/components/media/AdminImageField";
import { Select } from "@/components/ui/Select";
import type { CmsSectionSchema } from "@/services/cms";

export type ImageTarget =
  | { kind: "top" }
  | { kind: "array"; field: string; index: number };

type Props = {
  schema: CmsSectionSchema | null;
  content: Record<string, unknown>;
  layoutVariant: string;
  style?: Record<string, unknown> | null;
  dataSource?: Record<string, unknown> | null;
  onContentChange: (next: Record<string, unknown>) => void;
  onLayoutVariantChange: (variant: string) => void;
  onDataSourceChange: (next: Record<string, unknown> | null) => void;
  onStyleChange?: (next: Record<string, unknown> | null) => void;
  onPickImage?: (target: ImageTarget) => void;
};

function asString(value: unknown): string {
  if (value == null) return "";
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  return JSON.stringify(value, null, 2);
}

function isObjectRecord(v: unknown): v is Record<string, unknown> {
  return Boolean(v) && typeof v === "object" && !Array.isArray(v);
}

const LONG_TEXT_KEYS = new Set(["body", "description", "subheadline", "excerpt", "quote", "answer"]);

export function SchemaDrivenSectionForm({
  schema,
  content,
  layoutVariant,
  style,
  dataSource,
  onContentChange,
  onLayoutVariantChange,
  onDataSourceChange,
  onStyleChange,
  onPickImage,
}: Props) {
  const defaults = schema?.default_config ?? {};
  const mergedKeys = Array.from(new Set([...Object.keys(defaults), ...Object.keys(content)]));
  const dataSourceType = typeof dataSource?.type === "string" ? dataSource.type : "";
  const styleObj = style ?? {};

  function updateKey(key: string, value: unknown) {
    onContentChange({ ...content, [key]: value });
  }

  function renderCtaEditor(key: string, current: unknown) {
    const cta = isObjectRecord(current) ? current : { label: "", href: "" };
    return (
      <div key={key} className="space-y-2 rounded-md border border-[var(--color-border)] p-2.5">
        <div className="text-xs font-semibold uppercase text-[var(--color-ink-muted)]">{key}</div>
        <div className="grid gap-2 md:grid-cols-2">
          <Input
            label="Button label"
            value={asString(cta.label)}
            onChange={(e) => updateKey(key, { ...cta, label: e.target.value })}
          />
          <Input
            label="Link URL"
            value={asString(cta.href)}
            placeholder="/shop or https://..."
            onChange={(e) => updateKey(key, { ...cta, href: e.target.value })}
          />
        </div>
      </div>
    );
  }

  function renderArrayEditor(key: string, rawList: unknown[]) {
    const isStringArray =
      key === "chips" ||
      key === "columns" ||
      key.endsWith("_slugs") ||
      (rawList.length > 0 && rawList.every((x) => typeof x === "string"));

    if (isStringArray) {
      const items = rawList.map((x) => String(x ?? ""));
      return (
        <div key={key} className="space-y-2 rounded-md border border-[var(--color-border)] p-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase text-[var(--color-ink-muted)]">{key}</span>
            <Button
              variant="ghost"
              className="!px-2 !py-0.5 text-xs"
              onClick={() => updateKey(key, [...items, ""])}
            >
              + Add
            </Button>
          </div>
          {items.map((val, idx) => (
            <div key={idx} className="flex gap-1.5">
              <Input
                value={val}
                onChange={(e) => {
                  const next = [...items];
                  next[idx] = e.target.value;
                  updateKey(key, next);
                }}
              />
              <Button
                variant="ghost"
                className="!px-2 text-xs"
                onClick={() => updateKey(key, items.filter((_, i) => i !== idx))}
              >
                ×
              </Button>
            </div>
          ))}
        </div>
      );
    }

    if (key === "rows") {
      return (
        <label key={key} className="block text-sm">
          <span className="mb-1 block text-xs font-semibold uppercase text-[var(--color-ink-muted)]">
            {key} (JSON rows)
          </span>
          <textarea
            className="min-h-24 w-full rounded-md border border-[var(--color-border)] bg-transparent px-3 py-2 font-mono text-xs"
            value={asString(rawList)}
            onChange={(e) => {
              try {
                updateKey(key, JSON.parse(e.target.value || "[]"));
              } catch {
                /* keep editing until valid JSON */
              }
            }}
          />
        </label>
      );
    }

    const items = rawList.map((x) => (isObjectRecord(x) ? x : {}));
    const defaultItem = (): Record<string, unknown> => {
      if (key === "slides") {
        return { headline: "New slide", body: "", imageUrl: "", imageAlt: "", cta: { label: "Shop", href: "/shop" } };
      }
      if (key === "links") return { label: "Link", href: "/" };
      if (schema?.type === "faq_accordion") return { q: "Question?", a: "Answer." };
      if (schema?.type === "testimonials") return { quote: "", name: "", role: "" };
      return { title: "New item", body: "", href: "" };
    };

    return (
      <div key={key} className="space-y-2 rounded-md border border-[var(--color-border)] p-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase text-[var(--color-ink-muted)]">
            {key} ({items.length})
          </span>
          <Button
            variant="secondary"
            className="!px-2 !py-0.5 text-xs"
            onClick={() => updateKey(key, [...items, defaultItem()])}
          >
            + Add item
          </Button>
        </div>
        {items.map((item, idx) => {
          const itemKeys = Array.from(
            new Set([
              ...Object.keys(item),
              ...(key === "slides" ? ["headline", "body", "imageUrl", "imageAlt"] : []),
            ]),
          );
          return (
            <div key={idx} className="space-y-2 rounded border border-[var(--color-border)]/80 bg-[var(--color-canvas)] p-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold">Item #{idx + 1}</span>
                <div className="flex gap-1">
                  {onPickImage ? (
                    <Button
                      variant="ghost"
                      className="!px-1.5 !py-0.5 text-[11px]"
                      onClick={() => onPickImage({ kind: "array", field: key, index: idx })}
                    >
                      Pick image
                    </Button>
                  ) : null}
                  <Button
                    variant="ghost"
                    className="!px-1.5 !py-0.5 text-[11px]"
                    onClick={() => updateKey(key, items.filter((_, i) => i !== idx))}
                  >
                    Remove
                  </Button>
                </div>
              </div>
              {itemKeys.map((ik) => {
                const iv = item[ik];
                if (ik === "cta" || isObjectRecord(iv)) {
                  const sub = isObjectRecord(iv) ? iv : { label: "", href: "" };
                  return (
                    <div key={ik} className="grid gap-1.5 sm:grid-cols-2">
                      <Input
                        label={`${ik} label`}
                        value={asString(sub.label)}
                        onChange={(e) => {
                          const next = [...items];
                          next[idx] = { ...item, [ik]: { ...sub, label: e.target.value } };
                          updateKey(key, next);
                        }}
                      />
                      <Input
                        label={`${ik} href`}
                        value={asString(sub.href)}
                        onChange={(e) => {
                          const next = [...items];
                          next[idx] = { ...item, [ik]: { ...sub, href: e.target.value } };
                          updateKey(key, next);
                        }}
                      />
                    </div>
                  );
                }
                if (ik === "imageUrl" || ik === "image_url") {
                  return (
                    <div key={ik} className="space-y-1.5">
                      <AdminImageField
                        label="Slide image"
                        value={asString(iv) || null}
                        onChange={(next) => {
                          const nextItems = [...items];
                          nextItems[idx] = { ...item, imageUrl: next ?? "" };
                          updateKey(key, nextItems);
                        }}
                      />
                      {onPickImage ? (
                        <Button
                          variant="ghost"
                          className="!px-1.5 !py-0.5 text-[11px]"
                          onClick={() => onPickImage({ kind: "array", field: key, index: idx })}
                        >
                          Pick from media library
                        </Button>
                      ) : null}
                    </div>
                  );
                }
                return (
                  <Input
                    key={ik}
                    label={ik}
                    value={asString(iv)}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...item, [ik]: e.target.value };
                      updateKey(key, next);
                    }}
                  />
                );
              })}
            </div>
          );
        })}
      </div>
    );
  }

  if (!schema) {
    return (
      <p className="text-sm text-[var(--color-ink-muted)]">
        Select a registered section type to load its configuration schema.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-2">
        {(schema.layout_variants?.length ?? 0) > 0 ? (
          <Select
            label="Layout variant"
            value={layoutVariant}
            onChange={(e) => onLayoutVariantChange(e.target.value)}
          >
            <option value="">Default</option>
            {schema.layout_variants?.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </Select>
        ) : null}
        {(schema.data_sources?.length ?? 0) > 0 ? (
          <Select
            label="Data source"
            value={dataSourceType}
            onChange={(e) =>
              onDataSourceChange(e.target.value ? { ...(dataSource ?? {}), type: e.target.value } : null)
            }
          >
            <option value="">None</option>
            {schema.data_sources?.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </Select>
        ) : null}
      </div>

      {dataSourceType === "category" || dataSourceType === "brand" ? (
        <Input
          label={dataSourceType === "category" ? "Category slug" : "Brand slug"}
          value={asString(dataSource?.[dataSourceType])}
          onChange={(e) =>
            onDataSourceChange({
              ...(dataSource ?? { type: dataSourceType }),
              type: dataSourceType,
              [dataSourceType]: e.target.value,
            })
          }
          placeholder="e.g. audio-tech"
        />
      ) : null}

      {onStyleChange ? (
        <div className="grid gap-2 rounded-md border border-[var(--color-border)] p-2.5 sm:grid-cols-3">
          <Select
            label="Background"
            value={asString(styleObj.background || "default")}
            onChange={(e) => onStyleChange({ ...styleObj, background: e.target.value })}
          >
            <option value="default">Default</option>
            <option value="muted">Muted</option>
            <option value="warm">Warm Ivory</option>
            <option value="dark">Dark</option>
          </Select>
          <Select
            label="Spacing"
            value={asString(styleObj.spacing || "normal")}
            onChange={(e) => onStyleChange({ ...styleObj, spacing: e.target.value })}
          >
            <option value="compact">Compact</option>
            <option value="normal">Normal</option>
            <option value="relaxed">Relaxed</option>
          </Select>
          <Select
            label="Alignment"
            value={asString(styleObj.alignment || "left")}
            onChange={(e) => onStyleChange({ ...styleObj, alignment: e.target.value })}
          >
            <option value="left">Left</option>
            <option value="center">Center</option>
            <option value="right">Right</option>
          </Select>
        </div>
      ) : null}

      <div className="space-y-3">
        {mergedKeys.map((key) => {
          const value = content[key] ?? defaults[key];
          if (key === "cta" || key === "primary_cta" || key === "secondary_cta") {
            return renderCtaEditor(key, value);
          }
          if (key === "media") {
            const media = isObjectRecord(value) ? value : {};
            return (
              <div key={key} className="space-y-2 rounded-md border border-[var(--color-border)] p-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase text-[var(--color-ink-muted)]">Media</span>
                  {onPickImage ? (
                    <Button
                      variant="secondary"
                      className="!px-2 !py-0.5 text-xs"
                      onClick={() => onPickImage({ kind: "top" })}
                    >
                      Pick image
                    </Button>
                  ) : null}
                </div>
                <AdminImageField
                  label="Image"
                  value={asString(media.url ?? content.imageUrl)}
                  onChange={(next) =>
                    onContentChange({
                      ...content,
                      imageUrl: next ?? "",
                      media: { ...media, url: next ?? "" },
                    })
                  }
                />
                <Input
                  label="Image alt text"
                  value={asString(media.alt ?? content.imageAlt)}
                  onChange={(e) =>
                    onContentChange({
                      ...content,
                      imageAlt: e.target.value,
                      media: { ...media, alt: e.target.value },
                    })
                  }
                />
              </div>
            );
          }
          if (Array.isArray(value)) {
            return renderArrayEditor(key, value);
          }
          const isBool = typeof (defaults[key] ?? value) === "boolean";
          if (isBool) {
            return (
              <label key={key} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={Boolean(value)}
                  onChange={(e) => updateKey(key, e.target.checked)}
                />
                <span>{key}</span>
              </label>
            );
          }
          const isNumber = typeof (defaults[key] ?? value) === "number";
          if (isNumber) {
            return (
              <Input
                key={key}
                type="number"
                label={key}
                value={asString(value)}
                onChange={(e) => updateKey(key, e.target.value === "" ? null : Number(e.target.value))}
              />
            );
          }
          if (LONG_TEXT_KEYS.has(key)) {
            return (
              <label key={key} className="block text-sm">
                <span className="mb-1 block text-xs font-semibold uppercase text-[var(--color-ink-muted)]">
                  {key}
                </span>
                <textarea
                  className="min-h-24 w-full rounded-md border border-[var(--color-border)] bg-transparent px-3 py-2 text-sm"
                  value={asString(value)}
                  onChange={(e) => updateKey(key, e.target.value)}
                />
              </label>
            );
          }
          return (
            <Input
              key={key}
              label={key}
              value={asString(value)}
              onChange={(e) => updateKey(key, e.target.value)}
            />
          );
        })}
      </div>

      {schema.description ? (
        <p className="text-xs text-[var(--color-ink-muted)]">{schema.description}</p>
      ) : null}
    </div>
  );
}
