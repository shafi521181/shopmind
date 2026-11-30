import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { useAuth } from "@/context/AuthContext";
import { useUi } from "@/context/UiContext";
import { unwrapList } from "@/lib/api-list";
import { errorMessage } from "@/lib/errors";
import { SchemaDrivenSectionForm } from "@/features/cms/SchemaDrivenSectionForm";
import {
  approvePage,
  cancelPageSchedule,
  deleteSection,
  duplicateSection,
  getPage,
  issuePreviewToken,
  listRevisions,
  listSectionSchemas,
  publishPage,
  reorderSections,
  rollbackPage,
  setSectionEnabled,
  setSectionVisibility,
  submitPage,
  updatePage,
  upsertSection,
  type CmsPage,
  type CmsRevision,
  type CmsSection,
  type CmsSectionSchema,
} from "@/services/cms";

export function SectionBuilderPage() {
  const [params] = useSearchParams();
  const pageId = params.get("page") ?? "";
  const { pushToast } = useUi();
  const { hasPermission } = useAuth();
  const canManage = hasPermission("cms.manage");
  const canPublish = hasPermission("cms.publish");
  const [page, setPage] = useState<CmsPage | null>(null);
  const [schemas, setSchemas] = useState<CmsSectionSchema[]>([]);
  const [revisions, setRevisions] = useState<CmsRevision[]>([]);
  const [key, setKey] = useState("hero");
  const [type, setType] = useState("editorial_hero");
  const [content, setContent] = useState<Record<string, unknown>>({});
  const [layoutVariant, setLayoutVariant] = useState("");
  const [dataSourceType, setDataSourceType] = useState("");
  const [isHomepage, setIsHomepage] = useState(false);
  const [seo, setSeo] = useState({ seo_title: "", seo_description: "", noindex: false });
  const [scheduleAt, setScheduleAt] = useState("");
  const [rollbackVersion, setRollbackVersion] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);

  const activeSchema = useMemo(
    () => schemas.find((s) => s.type === type) ?? null,
    [schemas, type],
  );

  async function load() {
    if (!pageId) return;
    try {
      const [pageRes, schemaRes] = await Promise.all([getPage(pageId), listSectionSchemas()]);
      setPage(pageRes.data.page);
      const loadedSchemas = unwrapList<CmsSectionSchema>(schemaRes.data);
      setSchemas(loadedSchemas);
      const initialSchema = loadedSchemas.find((s) => s.type === type);
      if (initialSchema) {
        setContent((prev) => ({ ...(initialSchema.default_config ?? {}), ...prev }));
        if (!layoutVariant && initialSchema.default_layout_variant) {
          setLayoutVariant(initialSchema.default_layout_variant);
        }
      }
      setSeo({
        seo_title: pageRes.data.page.seo_title ?? "",
        seo_description: pageRes.data.page.seo_description ?? "",
        noindex: Boolean(pageRes.data.page.noindex),
      });
      if (canPublish || canManage) {
        const rev = await listRevisions(pageId);
        setRevisions(unwrapList<CmsRevision>(rev.data));
      }
      setDirty(false);
    } catch (err) {
      pushToast({ title: "Page load failed", description: errorMessage(err), tone: "error" });
    }
  }

  useEffect(() => {
    void Promise.resolve().then(() => load());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageId]);

  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!dirty) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  const sections = page?.sections ?? [];

  async function saveSection() {
    if (!pageId || !canManage) return;
    setBusy(true);
    try {
      await upsertSection(pageId, {
        key,
        type,
        content,
        sort_order: sections.length,
        is_homepage: isHomepage,
        layout_variant: layoutVariant || undefined,
        data_source: dataSourceType ? { type: dataSourceType } : undefined,
        lock_version: page?.lock_version,
      });
      pushToast({ title: "Section saved", tone: "success" });
      setDirty(false);
      await load();
    } catch (err) {
      pushToast({ title: "Save failed", description: errorMessage(err), tone: "error" });
    } finally {
      setBusy(false);
    }
  }

  async function move(section: CmsSection, dir: -1 | 1) {
    if (!pageId || !section.id || !canManage) return;
    const ordered = [...sections].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
    const idx = ordered.findIndex((s) => s.id === section.id);
    const swap = idx + dir;
    if (idx < 0 || swap < 0 || swap >= ordered.length) return;
    const a = ordered[idx];
    const b = ordered[swap];
    if (!a || !b) return;
    const next = [...ordered];
    next[idx] = b;
    next[swap] = a;
    try {
      await reorderSections(pageId, {
        lock_version: page?.lock_version,
        sections: next.map((s, i) => ({ id: s.id, sort_order: i })),
      });
      await load();
    } catch (err) {
      pushToast({ title: "Reorder failed", description: errorMessage(err), tone: "error" });
    }
  }

  if (!pageId) {
    return (
      <div className="surface-panel p-6 text-sm text-[var(--color-ink-muted)]">
        Open a page from the{" "}
        <Link className="text-[var(--color-ai-violet)]" to="/content/cms">
          page directory
        </Link>
        .
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[
          { label: "Content", to: "/content/cms" },
          { label: "CMS", to: "/content/cms" },
          { label: page?.title ?? "Section manager" },
        ]}
        title={page?.title ?? "Section manager"}
        description="Schema-driven section configuration, ordering, visibility, and publishing workflow."
        actions={
          <div className="flex flex-wrap gap-2">
            {page ? <StatusBadge status={page.workflow_status ?? page.status} /> : null}
            {canManage ? (
              <Button variant="secondary" disabled={busy} onClick={() => void submitPage(pageId).then(load)}>
                Submit review
              </Button>
            ) : null}
            {canPublish ? (
              <>
                <Button variant="secondary" disabled={busy} onClick={() => void approvePage(pageId).then(load)}>
                  Approve
                </Button>
                <Button
                  disabled={busy}
                  onClick={() =>
                    void publishPage(pageId, scheduleAt || undefined)
                      .then(() => {
                        pushToast({ title: scheduleAt ? "Scheduled" : "Published", tone: "success" });
                        return load();
                      })
                      .catch((err) =>
                        pushToast({ title: "Publish failed", description: errorMessage(err), tone: "error" }),
                      )
                  }
                >
                  {scheduleAt ? "Schedule" : "Publish"}
                </Button>
                <Button
                  variant="ghost"
                  onClick={() =>
                    void issuePreviewToken(pageId, { device: "desktop" }).then((res) => {
                      const sf = import.meta.env.VITE_STOREFRONT_URL ?? "http://127.0.0.1:3000";
                      const url = `${sf}/preview/cms?token=${encodeURIComponent(res.data.token)}`;
                      void navigator.clipboard?.writeText(url);
                      window.open(url, "_blank", "noopener,noreferrer");
                      pushToast({ title: "Storefront preview opened", description: res.data.expires_at, tone: "success" });
                    })
                  }
                >
                  Preview
                </Button>
              </>
            ) : null}
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="surface-panel space-y-3 p-4">
          <h2 className="text-sm font-semibold">Sections</h2>
          {sections.length === 0 ? (
            <p className="text-sm text-[var(--color-ink-muted)]">No sections yet.</p>
          ) : (
            <ul className="space-y-2">
              {sections
                .slice()
                .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
                .map((s) => (
                  <li key={s.id ?? s.key} className="rounded-md border border-[var(--color-border)] p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="font-medium">
                          {s.key} · {s.type}
                        </div>
                        <div className="text-xs text-[var(--color-ink-muted)]">
                          {s.is_enabled === false ? "Disabled · " : ""}
                          desktop {s.visibility?.desktop === false ? "off" : "on"} / mobile{" "}
                          {s.visibility?.mobile === false ? "off" : "on"}
                          {s.layout_variant ? ` · ${s.layout_variant}` : ""}
                          {s.global_section_id ? ` · global #${s.global_section_id}` : ""}
                        </div>
                      </div>
                      {canManage && s.id ? (
                        <div className="flex flex-wrap gap-1">
                          <Button variant="ghost" className="!px-2 !py-1 text-xs" onClick={() => void move(s, -1)}>
                            Up
                          </Button>
                          <Button variant="ghost" className="!px-2 !py-1 text-xs" onClick={() => void move(s, 1)}>
                            Down
                          </Button>
                          <Button
                            variant="ghost"
                            className="!px-2 !py-1 text-xs"
                            onClick={() =>
                              void setSectionEnabled(pageId, s.id!, !(s.is_enabled === false)).then(load)
                            }
                          >
                            {s.is_enabled === false ? "Enable" : "Disable"}
                          </Button>
                          <Button
                            variant="ghost"
                            className="!px-2 !py-1 text-xs"
                            onClick={() =>
                              void setSectionVisibility(pageId, s.id!, {
                                desktop: s.visibility?.desktop !== false,
                                mobile: !(s.visibility?.mobile !== false),
                              }).then(load)
                            }
                          >
                            Toggle mobile
                          </Button>
                          <Button
                            variant="ghost"
                            className="!px-2 !py-1 text-xs"
                            onClick={() => void duplicateSection(pageId, s.id!).then(load)}
                          >
                            Duplicate
                          </Button>
                          <Button
                            variant="ghost"
                            className="!px-2 !py-1 text-xs"
                            onClick={() =>
                              void deleteSection(pageId, s.id!)
                                .then(load)
                                .catch((err) =>
                                  pushToast({ title: "Delete failed", description: errorMessage(err), tone: "error" }),
                                )
                            }
                          >
                            Remove
                          </Button>
                          <Button
                            variant="secondary"
                            className="!px-2 !py-1 text-xs"
                            onClick={() => {
                              setKey(s.key);
                              setType(s.type);
                              setContent(s.content ?? {});
                              setLayoutVariant(s.layout_variant ?? "");
                              setDataSourceType(
                                typeof s.data_source?.type === "string" ? s.data_source.type : "",
                              );
                              setIsHomepage(Boolean(s.is_homepage));
                              setDirty(true);
                            }}
                          >
                            Edit
                          </Button>
                        </div>
                      ) : null}
                    </div>
                  </li>
                ))}
            </ul>
          )}
        </section>

        <section className="surface-panel space-y-3 p-4">
          <h2 className="text-sm font-semibold">Section configuration</h2>
          <div className="grid gap-3 md:grid-cols-2">
            <label className="block text-sm">
              <span className="mb-1 block text-[var(--color-ink-muted)]">Key</span>
              <Input
                value={key}
                onChange={(e) => {
                  setKey(e.target.value);
                  setDirty(true);
                }}
              />
            </label>
            <label className="block text-sm">
              <span className="mb-1 block text-[var(--color-ink-muted)]">Type</span>
              <Select
                value={type}
                onChange={(e) => {
                  const nextType = e.target.value;
                  const nextSchema = schemas.find((s) => s.type === nextType);
                  setType(nextType);
                  setContent({ ...(nextSchema?.default_config ?? {}) });
                  setLayoutVariant(nextSchema?.default_layout_variant ?? "");
                  setDirty(true);
                }}
              >
                {schemas.map((s) => (
                  <option key={s.type} value={s.type}>
                    {s.display_name ?? s.type}
                  </option>
                ))}
              </Select>
            </label>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={isHomepage} onChange={(e) => setIsHomepage(e.target.checked)} />
            Homepage section
          </label>
          <SchemaDrivenSectionForm
            schema={activeSchema}
            content={content}
            layoutVariant={layoutVariant}
            onContentChange={(next) => {
              setContent(next);
              setDirty(true);
            }}
            onLayoutVariantChange={(v) => {
              setLayoutVariant(v);
              setDirty(true);
            }}
            dataSource={dataSourceType ? { type: dataSourceType } : null}
            onDataSourceChange={(next) => {
              setDataSourceType(typeof next?.type === "string" ? next.type : "");
              setDirty(true);
            }}
          />
          {canManage ? (
            <Button disabled={busy} onClick={() => void saveSection()}>
              Save section
            </Button>
          ) : null}
        </section>
      </div>

      <section className="surface-panel grid gap-3 p-4 md:grid-cols-2">
        <div className="space-y-2">
          <h2 className="text-sm font-semibold">SEO & schedule</h2>
          <Input
            placeholder="SEO title"
            value={seo.seo_title}
            onChange={(e) => {
              setSeo((s) => ({ ...s, seo_title: e.target.value }));
              setDirty(true);
            }}
          />
          <Input
            placeholder="SEO description"
            value={seo.seo_description}
            onChange={(e) => {
              setSeo((s) => ({ ...s, seo_description: e.target.value }));
              setDirty(true);
            }}
          />
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={seo.noindex}
              onChange={(e) => setSeo((s) => ({ ...s, noindex: e.target.checked }))}
            />
            noindex
          </label>
          {canManage ? (
            <Button
              variant="secondary"
              onClick={() =>
                void updatePage(pageId, { ...seo, lock_version: page?.lock_version })
                  .then(() => {
                    pushToast({ title: "SEO saved", tone: "success" });
                    return load();
                  })
                  .catch((err) =>
                    pushToast({ title: "SEO save failed", description: errorMessage(err), tone: "error" }),
                  )
              }
            >
              Save SEO
            </Button>
          ) : null}
          {canPublish ? (
            <>
              <Input
                type="datetime-local"
                value={scheduleAt}
                onChange={(e) => setScheduleAt(e.target.value)}
              />
              <Button variant="ghost" onClick={() => void cancelPageSchedule(pageId).then(load)}>
                Cancel schedule
              </Button>
            </>
          ) : null}
        </div>
        <div className="space-y-2">
          <h2 className="text-sm font-semibold">Revisions</h2>
          {revisions.length === 0 ? (
            <p className="text-sm text-[var(--color-ink-muted)]">No revisions loaded.</p>
          ) : (
            <ul className="max-h-64 space-y-1 overflow-auto text-sm">
              {revisions.map((r) => (
                <li key={r.id ?? r.version} className="flex items-center justify-between gap-2">
                  <span>
                    v{r.version} {r.label ? `· ${r.label}` : ""}
                  </span>
                  {canPublish && r.version ? (
                    <Button
                      variant="ghost"
                      className="!px-2 !py-1 text-xs"
                      onClick={() => setRollbackVersion(r.version!)}
                    >
                      Restore
                    </Button>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <ConfirmDialog
        open={rollbackVersion !== null}
        title="Restore revision?"
        message={`This restores version ${rollbackVersion} into a new draft.`}
        confirmLabel="Restore"
        onCancel={() => setRollbackVersion(null)}
        onConfirm={() => {
          if (rollbackVersion == null) return;
          void rollbackPage(pageId, rollbackVersion)
            .then(() => {
              pushToast({ title: "Revision restored", tone: "success" });
              setRollbackVersion(null);
              return load();
            })
            .catch((err) =>
              pushToast({ title: "Rollback failed", description: errorMessage(err), tone: "error" }),
            );
        }}
      />
    </div>
  );
}
