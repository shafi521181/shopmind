import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { RequirePermission } from "@/components/auth/RequirePermission";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Drawer } from "@/components/ui/Drawer";
import { Input } from "@/components/ui/Input";
import { AdminImageField } from "@/components/media/AdminImageField";
import { Select } from "@/components/ui/Select";
import { useAuth } from "@/context/AuthContext";
import { useUi } from "@/context/UiContext";
import { ApiError } from "@/services/api-client";
import { unwrapList } from "@/lib/api-list";
import { errorMessage } from "@/lib/errors";
import { BuilderCanvas, type ViewportMode } from "@/features/cms/builder/BuilderCanvas";
import { BuilderInspector } from "@/features/cms/builder/BuilderInspector";
import { BuilderOutline } from "@/features/cms/builder/BuilderOutline";
import { MediaPickerModal } from "@/features/cms/builder/MediaPickerModal";
import { SectionLibraryModal } from "@/features/cms/builder/SectionLibraryModal";
import { useBuilderHistory } from "@/features/cms/builder/useBuilderHistory";
import { isPublishableSectionType } from "@/features/cms/builder/publishableSections";
import type { ImageTarget } from "@/features/cms/SchemaDrivenSectionForm";
import {
  approvePage,
  attachGlobalSection,
  batchSaveSections,
  cancelPageSchedule,
  compareRevisions,
  deleteSection,
  detachGlobalSection,
  duplicateSection,
  getPage,
  issuePreviewToken,
  listGlobalSections,
  listRevisions,
  listSectionSchemas,
  publishPage,
  rejectPage,
  reorderSections,
  rollbackPage,
  setSectionEnabled,
  submitPage,
  updatePage,
  upsertSection,
  type CmsGlobalSection,
  type CmsPage,
  type CmsRevision,
  type CmsSection,
  type CmsSectionSchema,
} from "@/services/cms";

const STOREFRONT_PREVIEW =
  import.meta.env.VITE_STOREFRONT_URL ?? "http://127.0.0.1:3000";

export function VisualBuilderPage() {
  return (
    <RequirePermission anyOf={["cms.manage", "cms.publish", "cms.view"]}>
      <VisualBuilderInner />
    </RequirePermission>
  );
}

function VisualBuilderInner() {
  const { pageId = "" } = useParams();
  const navigate = useNavigate();
  const { pushToast } = useUi();
  const { hasPermission } = useAuth();
  const canManage = hasPermission("cms.manage");
  const canPublish = hasPermission("cms.publish");

  const [page, setPage] = useState<CmsPage | null>(null);
  const [schemas, setSchemas] = useState<CmsSectionSchema[]>([]);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [viewport, setViewport] = useState<ViewportMode>("desktop");
  const [liveIframeUrl, setLiveIframeUrl] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [mediaTarget, setMediaTarget] = useState<ImageTarget | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [revisionsOpen, setRevisionsOpen] = useState(false);
  const [revisions, setRevisions] = useState<CmsRevision[]>([]);
  const [compareDiff, setCompareDiff] = useState<string[] | null>(null);
  const [globals, setGlobals] = useState<CmsGlobalSection[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<CmsSection | null>(null);
  const [scheduleAt, setScheduleAt] = useState("");
  const [seo, setSeo] = useState({
    title: "",
    slug: "",
    template: "default",
    locale: "en",
    seo_title: "",
    seo_description: "",
    seo_keywords: "",
    canonical_url: "",
    og_image_path: "",
    noindex: false,
  });

  const history = useBuilderHistory([]);
  const [confirmExit, setConfirmExit] = useState(false);

  const selected = useMemo(
    () => history.sections.find((s) => s.key === selectedKey) ?? null,
    [history.sections, selectedKey],
  );

  const selectedSchema = useMemo(() => {
    if (!selected) return null;
    return schemas.find((s) => s.type === selected.type) ?? null;
  }, [schemas, selected]);

  const load = useCallback(
    async (opts?: { mode?: "reset" | "push" | "keep"; selectKey?: string | null }) => {
      if (!pageId) return;
      try {
        const [pageRes, schemaRes] = await Promise.all([getPage(pageId), listSectionSchemas()]);
        const p = pageRes.data.page;
        setPage(p);
        const sections = [...(p.sections ?? [])].sort(
          (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0),
        );
        if (opts?.mode === "push") {
          history.push(sections);
        } else if (opts?.mode !== "keep") {
          history.reset(sections);
        }
        setSelectedKey((prev) => {
          if (opts?.selectKey !== undefined) return opts.selectKey;
          if (prev && sections.some((s) => s.key === prev)) return prev;
          return sections[0]?.key ?? null;
        });
        setSchemas(unwrapList<CmsSectionSchema>(schemaRes.data));
        setSeo({
          title: p.title,
          slug: p.slug,
          template: p.template ?? "default",
          locale: p.locale ?? "en",
          seo_title: p.seo_title ?? "",
          seo_description: p.seo_description ?? "",
          seo_keywords: p.seo_keywords ?? "",
          canonical_url: p.canonical_url ?? "",
          og_image_path: p.og_image_path ?? "",
          noindex: Boolean(p.noindex),
        });
        setDirty(false);
        if (canPublish || canManage) {
          const rev = await listRevisions(pageId);
          setRevisions(unwrapList<CmsRevision>(rev.data));
        }
        const g = await listGlobalSections({ per_page: "50" });
        setGlobals(unwrapList<CmsGlobalSection>(g.data));
      } catch (err) {
        pushToast({ title: "Builder load failed", description: errorMessage(err), tone: "error" });
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pageId, canManage, canPublish],
  );

  useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!dirty) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  function markLocal(next: CmsSection[]) {
    history.push(next);
    setDirty(true);
  }

  function patchSelected(patch: Partial<CmsSection>) {
    if (!selected) return;
    markLocal(history.sections.map((s) => (s.key === selected.key ? { ...s, ...patch } : s)));
  }

  async function persistNewSection(section: CmsSection) {
    if (!pageId || !canManage) return;
    setSaving(true);
    try {
      await upsertSection(pageId, {
        key: section.key,
        type: section.type,
        content: section.content ?? {},
        sort_order: section.sort_order ?? 0,
        is_homepage: Boolean(section.is_homepage || page?.slug === "home"),
        is_enabled: section.is_enabled !== false,
        visibility: section.visibility ?? { desktop: true, mobile: true },
        layout_variant: section.layout_variant || undefined,
        style: section.style ?? undefined,
        data_source: section.data_source ?? undefined,
        global_section_id: section.global_section_id ?? undefined,
        lock_version: page?.lock_version,
      });
      await load({ mode: "push", selectKey: section.key });
      setDirty(false);
      pushToast({ title: "Section added", tone: "success" });
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        pushToast({ title: "Version conflict", description: "Reload and retry.", tone: "error" });
      } else {
        pushToast({ title: "Add section failed", description: errorMessage(err), tone: "error" });
      }
      await load({ mode: "keep" });
    } finally {
      setSaving(false);
    }
  }

  async function saveDraft(): Promise<boolean> {
    if (!pageId || !canManage) return false;
    setSaving(true);
    try {
      const ordered = [...history.sections].map((s, i) => ({
        key: s.key,
        type: s.type,
        content: s.content ?? {},
        sort_order: i,
        is_homepage: Boolean(s.is_homepage || page?.slug === "home"),
        is_enabled: s.is_enabled !== false,
        visibility: s.visibility ?? { desktop: true, mobile: true },
        layout_variant: s.layout_variant || undefined,
        layout: s.layout ?? undefined,
        style: s.style ?? undefined,
        data_source: s.data_source ?? undefined,
        global_section_id: s.global_section_id ?? undefined,
      }));

      const res = await batchSaveSections(pageId, {
        lock_version: page?.lock_version,
        sections: ordered,
      });
      setPage(res.data);
      const updated = [...(res.data.sections ?? [])].sort(
        (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0),
      );
      history.push(updated);
      setDirty(false);
      pushToast({ title: "Draft saved", tone: "success" });
      const rev = await listRevisions(pageId);
      setRevisions(unwrapList<CmsRevision>(rev.data));
      return true;
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        pushToast({ title: "Version conflict", description: "Reload and retry.", tone: "error" });
      } else {
        pushToast({ title: "Save failed", description: errorMessage(err), tone: "error" });
      }
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function onReorder(next: CmsSection[]) {
    const normalized = next.map((s, i) => ({ ...s, sort_order: i }));
    markLocal(normalized);
    if (!pageId || !canManage) return;
    if (normalized.some((s) => !s.id)) return;
    try {
      await reorderSections(pageId, {
        lock_version: page?.lock_version,
        sections: normalized.map((s, i) => ({ id: s.id, key: s.key, sort_order: i })),
      });
      setPage((p) => (p ? { ...p, lock_version: (p.lock_version ?? 1) + 1 } : p));
      setDirty(false);
    } catch (err) {
      pushToast({ title: "Reorder failed", description: errorMessage(err), tone: "error" });
      await load({ mode: "keep" });
    }
  }

  function moveSection(target: CmsSection, dir: -1 | 1) {
    const ordered = [...history.sections].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
    const idx = ordered.findIndex((s) => s.key === target.key);
    const swap = idx + dir;
    if (idx < 0 || swap < 0 || swap >= ordered.length) return;
    const a = ordered[idx];
    const b = ordered[swap];
    if (!a || !b) return;
    const next = [...ordered];
    next[idx] = b;
    next[swap] = a;
    void onReorder(next.map((s, i) => ({ ...s, sort_order: i })));
  }

  async function openPreview(mode: "tab" | "inline") {
    if (!pageId) return;
    try {
      if (dirty) {
        const ok = await saveDraft();
        if (!ok) return;
      }
      const res = await issuePreviewToken(pageId, {
        device: viewport === "mobile" ? "mobile" : "desktop",
        locale: page?.locale ?? "en",
      });
      const url = `${STOREFRONT_PREVIEW}/preview/cms?token=${encodeURIComponent(res.data.token)}`;
      if (mode === "inline") {
        setLiveIframeUrl(url);
      } else {
        window.open(url, "_blank", "noopener,noreferrer");
      }
    } catch (err) {
      pushToast({ title: "Preview failed", description: errorMessage(err), tone: "error" });
    }
  }

  const workflow = page?.workflow_status ?? page?.status ?? "draft";
  const publishBlockedReason = !canPublish
    ? "Publish disabled: requires cms.publish permission."
    : workflow === "draft"
      ? "Approval required: click Submit, then Approve before Publish."
      : workflow === "in_review"
        ? "In review: click Approve before Publish."
        : null;

  if (!pageId) {
    return <div className="p-6">Missing page id.</div>;
  }

  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col bg-[var(--color-surface)]">
      <header className="flex flex-wrap items-center gap-2 border-b border-[var(--color-border)] px-3 py-2">
        <button
          type="button"
          className="text-sm text-[var(--color-ai-violet)]"
          onClick={() => {
            if (dirty) setConfirmExit(true);
            else navigate("/content/cms");
          }}
        >
          ← Pages
        </button>
        <div className="min-w-0 flex-1">
          <div className="truncate font-semibold">{page?.title ?? "Loading…"}</div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--color-ink-muted)]">
            <span>/{page?.slug}</span>
            <span>({page?.locale ?? "en"})</span>
            {page ? <StatusBadge status={workflow} /> : null}
            {dirty ? (
              <span className="font-semibold text-amber-700">Unsaved changes</span>
            ) : (
              <span>Saved</span>
            )}
            {page?.published_at ? (
              <span>Published {new Date(page.published_at).toLocaleString()}</span>
            ) : null}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1">
          <Button variant="ghost" disabled={!history.canUndo} onClick={() => history.undo()}>
            Undo
          </Button>
          <Button variant="ghost" disabled={!history.canRedo} onClick={() => history.redo()}>
            Redo
          </Button>
          {(["desktop", "laptop", "tablet", "mobile"] as ViewportMode[]).map((mode) => (
            <Button
              key={mode}
              variant={viewport === mode ? "secondary" : "ghost"}
              className="!px-2 text-xs capitalize"
              onClick={() => setViewport(mode)}
            >
              {mode}
            </Button>
          ))}
          <Button
            variant={liveIframeUrl ? "secondary" : "ghost"}
            className="!px-2 text-xs"
            onClick={() => {
              if (liveIframeUrl) setLiveIframeUrl(null);
              else void openPreview("inline");
            }}
          >
            {liveIframeUrl ? "Schematic view" : "Live frame"}
          </Button>
          {canManage ? (
            <Button disabled={saving} onClick={() => void saveDraft()}>
              Save draft
            </Button>
          ) : null}
          <Button variant="secondary" onClick={() => void openPreview("tab")}>
            Preview
          </Button>
          <Button variant="ghost" onClick={() => setSettingsOpen(true)}>
            SEO & Settings
          </Button>
          <Button variant="ghost" onClick={() => setRevisionsOpen(true)}>
            Revisions ({revisions.length})
          </Button>
          {canManage && workflow === "draft" ? (
            <Button
              variant="secondary"
              onClick={() =>
                void (dirty ? saveDraft() : Promise.resolve(true)).then((ok) => {
                  if (!ok) return;
                  return submitPage(pageId).then(() => {
                    pushToast({ title: "Submitted for review", tone: "success" });
                    return load();
                  });
                })
              }
            >
              Submit
            </Button>
          ) : null}
          {canPublish && workflow === "in_review" ? (
            <>
              <Button
                variant="secondary"
                onClick={() =>
                  void approvePage(pageId).then(() => {
                    pushToast({ title: "Approved", tone: "success" });
                    return load();
                  })
                }
              >
                Approve
              </Button>
              <Button
                variant="ghost"
                onClick={() =>
                  void rejectPage(pageId, "Needs revision").then(() => {
                    pushToast({ title: "Returned to draft", tone: "info" });
                    return load();
                  })
                }
              >
                Reject
              </Button>
            </>
          ) : null}
          {canPublish ? (
            <>
              <Input
                type="datetime-local"
                className="!w-auto"
                value={scheduleAt}
                onChange={(e) => setScheduleAt(e.target.value)}
                aria-label="Schedule publish time"
              />
              <Button
                disabled={Boolean(publishBlockedReason)}
                title={publishBlockedReason ?? "Publish snapshot to storefront"}
                onClick={() =>
                  void (dirty ? saveDraft() : Promise.resolve(true)).then((ok) => {
                    if (!ok) return;
                    return publishPage(pageId, scheduleAt || undefined)
                      .then(() => {
                        pushToast({
                          title: scheduleAt ? "Scheduled" : "Published to storefront",
                          tone: "success",
                        });
                        setScheduleAt("");
                        return load();
                      })
                      .catch((err) =>
                        pushToast({
                          title: "Publish failed",
                          description: errorMessage(err),
                          tone: "error",
                        }),
                      );
                  })
                }
              >
                {scheduleAt ? "Schedule" : "Publish"}
              </Button>
              {workflow === "scheduled" ? (
                <Button
                  variant="ghost"
                  onClick={() =>
                    void cancelPageSchedule(pageId).then(() => {
                      pushToast({ title: "Schedule cancelled", tone: "info" });
                      return load();
                    })
                  }
                >
                  Cancel schedule
                </Button>
              ) : null}
            </>
          ) : null}
          <Button
            variant="ghost"
            onClick={() => {
              if (dirty) setConfirmExit(true);
              else navigate("/content/cms");
            }}
          >
            Exit
          </Button>
        </div>
      </header>

      {publishBlockedReason ? (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-1.5 text-xs text-amber-900">
          {publishBlockedReason}
        </div>
      ) : null}

      <div className="flex min-h-0 flex-1">
        <BuilderOutline
          sections={history.sections}
          selectedKey={selectedKey}
          query={query}
          onQueryChange={setQuery}
          onSelect={setSelectedKey}
          onReorder={(next) => void onReorder(next)}
          onMoveStep={moveSection}
          onAdd={() => setLibraryOpen(true)}
          onDuplicate={(section) => {
            if (!section.id) return;
            void duplicateSection(pageId, section.id)
              .then((res) => {
                pushToast({ title: "Section duplicated", tone: "success" });
                return load({ mode: "push", selectKey: res.data.key });
              })
              .catch((err) =>
                pushToast({ title: "Duplicate failed", description: errorMessage(err), tone: "error" }),
              );
          }}
          onDelete={(section) => setDeleteTarget(section)}
          onToggleEnabled={(section) => {
            if (!section.id) {
              patchSelected({ is_enabled: !(section.is_enabled === false) });
              return;
            }
            void setSectionEnabled(pageId, section.id, section.is_enabled === false)
              .then(() => load({ mode: "push", selectKey: section.key }))
              .catch((err) =>
                pushToast({ title: "Toggle failed", description: errorMessage(err), tone: "error" }),
              );
          }}
          canManage={canManage}
        />

        <BuilderCanvas
          sections={history.sections}
          selectedKey={selectedKey}
          viewport={viewport}
          onSelect={setSelectedKey}
          saving={saving}
          livePreviewUrl={liveIframeUrl}
        />

        <BuilderInspector
          section={selected}
          schema={selectedSchema}
          globals={globals}
          canManage={canManage}
          onChange={patchSelected}
          onOpenMedia={(target) => setMediaTarget(target)}
          onAttachGlobal={(globalId) => {
            const g = globals.find((x) => x.id === globalId);
            if (!g || !pageId) return;
            const key = `global-${g.key}-${Date.now().toString(36).slice(-3)}`;
            void attachGlobalSection(g.id, {
              page_id: Number(pageId),
              key,
              sort_order: history.sections.length,
            })
              .then((res) => {
                pushToast({ title: "Global section attached", tone: "success" });
                return load({ mode: "push", selectKey: res.data.key });
              })
              .catch((err) =>
                pushToast({ title: "Attach failed", description: errorMessage(err), tone: "error" }),
              );
          }}
          onDetachGlobal={(section) => {
            if (!section.id) {
              patchSelected({ global_section_id: null });
              return;
            }
            void detachGlobalSection(section.id)
              .then(() => {
                pushToast({ title: "Detached as independent local section", tone: "success" });
                return load({ mode: "push", selectKey: section.key });
              })
              .catch((err) =>
                pushToast({ title: "Detach failed", description: errorMessage(err), tone: "error" }),
              );
          }}
        />
      </div>

      <SectionLibraryModal
        open={libraryOpen}
        schemas={schemas}
        onClose={() => setLibraryOpen(false)}
        onPick={(schema) => {
          if (!isPublishableSectionType(schema.type)) return;
          const key = `${schema.type.replace(/_/g, "-")}-${Date.now().toString(36).slice(-4)}`;
          const section: CmsSection = {
            key,
            type: schema.type,
            content: { ...(schema.default_config ?? {}) },
            sort_order: history.sections.length,
            is_enabled: true,
            visibility: { desktop: true, mobile: true },
            layout_variant: schema.default_layout_variant ?? schema.layout_variants?.[0] ?? null,
          };
          void persistNewSection(section);
        }}
      />

      <MediaPickerModal
        open={mediaTarget != null}
        onClose={() => setMediaTarget(null)}
        onPick={(asset) => {
          if (!mediaTarget || !selected) return;
          const url = asset.url || asset.path;
          const alt = asset.alt_text ?? asset.filename;
          if (mediaTarget.kind === "array") {
            const list = Array.isArray(selected.content?.[mediaTarget.field])
              ? [...(selected.content?.[mediaTarget.field] as Array<Record<string, unknown>>)]
              : [];
            const item = list[mediaTarget.index] ?? {};
            list[mediaTarget.index] = { ...item, imageUrl: url, imageAlt: alt };
            patchSelected({
              content: {
                ...(selected.content ?? {}),
                [mediaTarget.field]: list,
              },
            });
            return;
          }
          patchSelected({
            content: {
              ...(selected.content ?? {}),
              imageUrl: url,
              imageAlt: alt,
              media: { url, alt, id: asset.id },
            },
          });
        }}
      />

      <Drawer open={settingsOpen} onClose={() => setSettingsOpen(false)} title="Page settings & SEO">
        <div className="space-y-3 p-4">
          <Input label="Title" value={seo.title} onChange={(e) => setSeo((s) => ({ ...s, title: e.target.value }))} />
          <Input label="Slug" value={seo.slug} onChange={(e) => setSeo((s) => ({ ...s, slug: e.target.value }))} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Select
              label="Template"
              value={seo.template}
              onChange={(e) => setSeo((s) => ({ ...s, template: e.target.value }))}
            >
              <option value="default">Default</option>
              <option value="home">Homepage</option>
              <option value="about">About</option>
              <option value="help">Help Center</option>
              <option value="journal">Journal</option>
              <option value="contact">Contact</option>
              <option value="policy">Policy / Returns</option>
              <option value="shop">Shop Editorial</option>
              <option value="category">Category Editorial</option>
              <option value="product">Product Editorial</option>
              <option value="deals">Deals Editorial</option>
              <option value="brand">Brand Editorial</option>
            </Select>
            <Select
              label="Locale"
              value={seo.locale}
              onChange={(e) => setSeo((s) => ({ ...s, locale: e.target.value }))}
            >
              <option value="en">English (en)</option>
              <option value="bn">Bangla (bn)</option>
            </Select>
          </div>
          <Input
            label="Meta title"
            value={seo.seo_title}
            onChange={(e) => setSeo((s) => ({ ...s, seo_title: e.target.value }))}
          />
          <label className="block text-sm">
            <span className="mb-1 block text-xs font-semibold text-muted">Meta description</span>
            <textarea
              className="min-h-20 w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] px-3 py-2 text-sm"
              value={seo.seo_description}
              onChange={(e) => setSeo((s) => ({ ...s, seo_description: e.target.value }))}
            />
          </label>
          <Input
            label="Keywords"
            value={seo.seo_keywords}
            onChange={(e) => setSeo((s) => ({ ...s, seo_keywords: e.target.value }))}
          />
          <Input
            label="Canonical URL"
            value={seo.canonical_url}
            onChange={(e) => setSeo((s) => ({ ...s, canonical_url: e.target.value }))}
            placeholder="https://..."
          />
          <AdminImageField
            label="Open Graph image"
            value={seo.og_image_path}
            onChange={(next) => setSeo((s) => ({ ...s, og_image_path: next ?? "" }))}
            hint="Shown when the page is shared on social media (1200×630 recommended)."
          />
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={seo.noindex}
              onChange={(e) => setSeo((s) => ({ ...s, noindex: e.target.checked }))}
            />
            noindex (hide from search engines)
          </label>
          <div className="rounded-md bg-[var(--color-canvas)] p-3 text-xs">
            <p className="font-semibold uppercase text-muted">Search preview</p>
            <p className="mt-1 text-sm font-medium text-blue-700">{seo.seo_title || seo.title}</p>
            <p className="text-green-700">{seo.canonical_url || `${STOREFRONT_PREVIEW}/${seo.slug}`}</p>
            <p className="text-muted">{seo.seo_description || "Meta description preview..."}</p>
          </div>
          {canManage ? (
            <Button
              onClick={() =>
                void updatePage(pageId, { ...seo, lock_version: page?.lock_version })
                  .then(() => {
                    pushToast({ title: "Page settings saved", tone: "success" });
                    setSettingsOpen(false);
                    return load({ mode: "keep" });
                  })
                  .catch((err) =>
                    pushToast({ title: "Settings save failed", description: errorMessage(err), tone: "error" }),
                  )
              }
            >
              Save settings
            </Button>
          ) : null}
        </div>
      </Drawer>

      <Drawer open={revisionsOpen} onClose={() => setRevisionsOpen(false)} title="Revision history">
        <div className="space-y-3 p-4">
          {compareDiff ? (
            <div className="rounded border border-[var(--color-border)] bg-[var(--color-canvas)] p-3 text-xs">
              <p className="font-semibold">Changed keys vs previous version:</p>
              <p className="mt-1 text-muted">{compareDiff.join(", ") || "No changes"}</p>
            </div>
          ) : null}
          {revisions.length === 0 ? (
            <p className="text-sm text-muted">No revisions recorded yet.</p>
          ) : (
            revisions.map((r, idx) => (
              <div
                key={r.id ?? r.version}
                className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--color-border)] p-3 text-xs"
              >
                <div>
                  <div className="font-semibold">
                    v{r.version} {r.label ? `· ${r.label}` : ""}
                  </div>
                  <div className="text-muted">
                    {r.change_summary || "Snapshot"}{" "}
                    {r.created_at ? `· ${new Date(r.created_at).toLocaleString()}` : ""}
                  </div>
                </div>
                <div className="flex gap-1">
                  {idx < revisions.length - 1 && r.version && revisions[idx + 1]?.version ? (
                    <Button
                      variant="ghost"
                      className="!px-2 !py-1 text-xs"
                      onClick={() => {
                        const left = revisions[idx + 1]?.version;
                        if (!left || !r.version) return;
                        void compareRevisions(pageId, left, r.version).then((res) =>
                          setCompareDiff(res.data.changed_keys),
                        );
                      }}
                    >
                      Diff
                    </Button>
                  ) : null}
                  {r.version ? (
                    <Button
                      variant="ghost"
                      className="!px-2 !py-1 text-xs"
                      onClick={() =>
                        void issuePreviewToken(pageId, {
                          revision_version: r.version,
                          device: viewport === "mobile" ? "mobile" : "desktop",
                        }).then((res) => {
                          window.open(
                            `${STOREFRONT_PREVIEW}/preview/cms?token=${encodeURIComponent(res.data.token)}`,
                            "_blank",
                            "noopener,noreferrer",
                          );
                        })
                      }
                    >
                      Preview
                    </Button>
                  ) : null}
                  {canPublish && r.version ? (
                    <Button
                      variant="secondary"
                      className="!px-2 !py-1 text-xs"
                      onClick={() => {
                        if (!r.version || !window.confirm(`Restore revision v${r.version} to draft?`)) return;
                        void rollbackPage(pageId, r.version)
                          .then(() => {
                            pushToast({ title: `Restored v${r.version} to draft`, tone: "success" });
                            setRevisionsOpen(false);
                            return load();
                          })
                          .catch((err) =>
                            pushToast({
                              title: "Rollback failed",
                              description: errorMessage(err),
                              tone: "error",
                            }),
                          );
                      }}
                    >
                      Restore
                    </Button>
                  ) : null}
                </div>
              </div>
            ))
          )}
        </div>
      </Drawer>

      <ConfirmDialog
        open={deleteTarget != null}
        title="Delete section?"
        message={`Remove “${deleteTarget?.key}” from this page. You can restore via Revisions.`}
        confirmLabel="Delete"
        danger
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          const target = deleteTarget;
          setDeleteTarget(null);
          if (!target?.id) {
            markLocal(history.sections.filter((s) => s.key !== target?.key));
            return;
          }
          void deleteSection(pageId, target.id)
            .then(() => {
              pushToast({ title: "Section deleted", tone: "success" });
              return load({ mode: "push" });
            })
            .catch((err) =>
              pushToast({ title: "Delete failed", description: errorMessage(err), tone: "error" }),
            );
        }}
      />

      <ConfirmDialog
        open={confirmExit}
        title="Unsaved CMS changes"
        message="Leave the Visual Builder? Unsaved draft edits will be lost."
        confirmLabel="Leave"
        danger
        onCancel={() => setConfirmExit(false)}
        onConfirm={() => {
          setConfirmExit(false);
          navigate("/content/cms");
        }}
      />
    </div>
  );
}
