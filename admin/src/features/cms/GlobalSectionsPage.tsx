import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Button } from "@/components/ui/Button";
import { Drawer } from "@/components/ui/Drawer";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Spinner } from "@/components/ui/Spinner";
import { useAuth } from "@/context/AuthContext";
import { useUi } from "@/context/UiContext";
import { SchemaDrivenSectionForm } from "@/features/cms/SchemaDrivenSectionForm";
import { unwrapList } from "@/lib/api-list";
import { errorMessage } from "@/lib/errors";
import {
  archiveGlobalSection,
  attachGlobalSection,
  createGlobalSection,
  getGlobalSection,
  listGlobalSections,
  listPages,
  listSectionSchemas,
  publishGlobalSection,
  updateGlobalSection,
  type CmsGlobalSection,
  type CmsPage,
  type CmsSectionSchema,
} from "@/services/cms";

type UsageRow = {
  pageId: number;
  title: string;
  slug: string;
  status: string;
};

export function GlobalSectionsPage() {
  const { pushToast } = useUi();
  const { hasPermission } = useAuth();
  const canManage = hasPermission("cms.manage");
  const canPublish = hasPermission("cms.publish");
  const [rows, setRows] = useState<CmsGlobalSection[]>([]);
  const [loading, setLoading] = useState(true);
  const [schemas, setSchemas] = useState<CmsSectionSchema[]>([]);
  const [pages, setPages] = useState<CmsPage[]>([]);
  const [key, setKey] = useState("");
  const [type, setType] = useState("announcement_bar");
  const [headline, setHeadline] = useState("");
  const [usageById, setUsageById] = useState<Record<number, UsageRow[]>>({});
  const [editing, setEditing] = useState<CmsGlobalSection | null>(null);
  const [attachPageId, setAttachPageId] = useState("");
  const [syncDrafts, setSyncDrafts] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const [list, schemaRes, pagesRes] = await Promise.all([
        listGlobalSections(),
        listSectionSchemas(),
        listPages({ per_page: "50" }),
      ]);
      const globals = unwrapList<CmsGlobalSection>(list.data);
      setRows(globals);
      setSchemas(unwrapList<CmsSectionSchema>(schemaRes.data));
      const pList = unwrapList<CmsPage>(pagesRes.data);
      setPages(pList);
      if (!attachPageId && pList[0]) setAttachPageId(String(pList[0].id));

      const usageEntries = await Promise.all(
        globals.map(async (g) => {
          try {
            const detail = await getGlobalSection(g.id);
            const pageSections = detail.data.page_sections ?? [];
            const usages: UsageRow[] = pageSections
              .map((ps) => {
                const page = (ps as { page?: { id: number; title: string; slug: string; status: string } }).page;
                if (!page) return null;
                return {
                  pageId: page.id,
                  title: page.title,
                  slug: page.slug,
                  status: page.status,
                };
              })
              .filter((u): u is UsageRow => Boolean(u));
            return [g.id, usages] as const;
          } catch {
            return [g.id, [] as UsageRow[]] as const;
          }
        }),
      );
      setUsageById(Object.fromEntries(usageEntries));
    } catch (err) {
      pushToast({ title: "Global sections failed", description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void Promise.resolve().then(() => load());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const editSchema = editing ? schemas.find((s) => s.type === editing.type) ?? null : null;

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Content", to: "/content/cms" }, { label: "Global sections" }]}
        title="Global sections"
        description="Header announcement bar, footer CTA, and reusable blocks with draft/publish isolation."
      />
      {canManage ? (
        <div className="surface-panel grid gap-3 p-4 md:grid-cols-4">
          <Input placeholder="Key (e.g. site-announcement)" value={key} onChange={(e) => setKey(e.target.value)} />
          <Select value={type} onChange={(e) => setType(e.target.value)}>
            {schemas.map((s) => (
              <option key={s.type} value={s.type}>
                {s.display_name ?? s.type}
              </option>
            ))}
          </Select>
          <Input placeholder="Headline / message" value={headline} onChange={(e) => setHeadline(e.target.value)} />
          <Button
            disabled={!key.trim()}
            onClick={() =>
              void createGlobalSection({
                key: key.trim(),
                type,
                content:
                  type === "announcement_bar"
                    ? { message: headline || "Announcement" }
                    : type === "trust_strip"
                      ? { items: [{ title: headline || "Trust" }] }
                      : { headline },
              })
                .then(() => {
                  pushToast({ title: "Global section created (draft)", tone: "success" });
                  setKey("");
                  setHeadline("");
                  return load();
                })
                .catch((err) =>
                  pushToast({ title: "Create failed", description: errorMessage(err), tone: "error" }),
                )
            }
          >
            Create draft
          </Button>
        </div>
      ) : null}

      <div className="surface-panel divide-y divide-[var(--color-border)]">
        {loading ? (
          <div className="p-4">
            <Spinner label="Loading global sections…" />
          </div>
        ) : rows.length === 0 ? (
          <p className="p-4 text-sm text-[var(--color-ink-muted)]">No global sections yet.</p>
        ) : (
          rows.map((r) => {
            const usages = usageById[r.id] ?? [];
            return (
              <div key={r.id} className="flex flex-col gap-3 p-4 text-sm md:flex-row md:items-center md:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2 font-medium">
                    <span>{r.key}</span>
                    <StatusBadge status={r.type} />
                    <StatusBadge status={r.status ?? "draft"} />
                    {r.is_enabled === false ? <StatusBadge status="disabled" /> : null}
                  </div>
                  <div className="mt-1 text-xs text-[var(--color-ink-muted)]">
                    Locale: {r.locale ?? "en"}
                    {r.published_at ? ` · Published ${new Date(r.published_at).toLocaleString()}` : ""}
                  </div>
                  <div className="mt-1 text-xs text-[var(--color-ink-muted)]">
                    {usages.length === 0 ? (
                      "Not attached to page sections (announcement_bar & global_footer_cta auto-render in shell when published)"
                    ) : (
                      <>
                        Used on:{" "}
                        {usages.map((u, i) => (
                          <span key={`${u.pageId}-${i}`}>
                            {i > 0 ? ", " : null}
                            <Link className="text-[var(--color-ai-violet)]" to={`/content/cms/visual/${u.pageId}`}>
                              {u.title}
                            </Link>{" "}
                            ({u.slug}, {u.status})
                          </span>
                        ))}
                      </>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {canManage ? (
                    <Button variant="secondary" className="text-xs" onClick={() => setEditing(r)}>
                      Edit
                    </Button>
                  ) : null}
                  {canPublish ? (
                    <Button
                      className="text-xs"
                      onClick={() =>
                        void publishGlobalSection(r.id)
                          .then(() => {
                            pushToast({ title: "Global section published", tone: "success" });
                            return load();
                          })
                          .catch((err) =>
                            pushToast({ title: "Publish failed", description: errorMessage(err), tone: "error" }),
                          )
                      }
                    >
                      Publish
                    </Button>
                  ) : null}
                  {canManage ? (
                    <Button
                      variant="ghost"
                      className="text-xs"
                      onClick={() =>
                        void archiveGlobalSection(r.id, false)
                          .then(() => {
                            pushToast({ title: "Global section disabled", tone: "info" });
                            return load();
                          })
                          .catch((err) =>
                            pushToast({ title: "Archive blocked", description: errorMessage(err), tone: "error" }),
                          )
                      }
                    >
                      Disable
                    </Button>
                  ) : null}
                </div>
              </div>
            );
          })
        )}
      </div>

      <Drawer open={editing != null} onClose={() => setEditing(null)} title={`Edit ${editing?.key ?? ""}`}>
        {editing ? (
          <div className="space-y-4 p-4">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={editing.is_enabled !== false}
                onChange={(e) => setEditing({ ...editing, is_enabled: e.target.checked })}
              />
              Enabled
            </label>
            <SchemaDrivenSectionForm
              schema={editSchema}
              content={editing.content ?? {}}
              layoutVariant={editing.layout_variant ?? ""}
              style={editing.style}
              dataSource={editing.data_source}
              onContentChange={(content) => setEditing({ ...editing, content })}
              onLayoutVariantChange={(layout_variant) => setEditing({ ...editing, layout_variant })}
              onStyleChange={(style) => setEditing({ ...editing, style })}
              onDataSourceChange={(data_source) => setEditing({ ...editing, data_source })}
            />
            <label className="flex items-center gap-2 text-xs text-muted">
              <input
                type="checkbox"
                checked={syncDrafts}
                onChange={(e) => setSyncDrafts(e.target.checked)}
              />
              Sync draft content to linked draft page sections (never mutates published snapshots)
            </label>
            <Button
              onClick={() =>
                void updateGlobalSection(editing.id, {
                  type: editing.type,
                  content: editing.content ?? {},
                  layout_variant: editing.layout_variant || undefined,
                  style: editing.style ?? undefined,
                  data_source: editing.data_source ?? undefined,
                  is_enabled: editing.is_enabled !== false,
                  sync_linked_drafts: syncDrafts,
                })
                  .then(() => {
                    pushToast({ title: "Global draft saved", tone: "success" });
                    setEditing(null);
                    return load();
                  })
                  .catch((err) =>
                    pushToast({ title: "Update failed", description: errorMessage(err), tone: "error" }),
                  )
              }
            >
              Save draft
            </Button>

            {pages.length > 0 ? (
              <div className="space-y-2 border-t border-[var(--color-border)] pt-3">
                <Select
                  label="Attach to page"
                  value={attachPageId}
                  onChange={(e) => setAttachPageId(e.target.value)}
                >
                  {pages.map((p) => (
                    <option key={p.id} value={String(p.id)}>
                      {p.title} (/{p.slug})
                    </option>
                  ))}
                </Select>
                <Button
                  variant="secondary"
                  disabled={!attachPageId}
                  onClick={() =>
                    void attachGlobalSection(editing.id, {
                      page_id: Number(attachPageId),
                      key: `global-${editing.key}-${Date.now().toString(36).slice(-3)}`,
                    })
                      .then(() => {
                        pushToast({ title: "Attached to page", tone: "success" });
                        return load();
                      })
                      .catch((err) =>
                        pushToast({ title: "Attach failed", description: errorMessage(err), tone: "error" }),
                      )
                  }
                >
                  Attach to selected page
                </Button>
              </div>
            ) : null}
          </div>
        ) : null}
      </Drawer>
    </div>
  );
}
