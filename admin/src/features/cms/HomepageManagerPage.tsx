import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { Spinner } from "@/components/ui/Spinner";
import { useAuth } from "@/context/AuthContext";
import { useUi } from "@/context/UiContext";
import { errorMessage } from "@/lib/errors";
import { unwrapPaginator } from "@/lib/paginator";
import {
  createPage,
  getPage,
  issuePreviewToken,
  listPages,
  type CmsPage,
  type CmsSection,
} from "@/services/cms";

const STOREFRONT_URL = import.meta.env.VITE_STOREFRONT_URL ?? "http://127.0.0.1:3000";

export function HomepageManagerPage() {
  const { pushToast } = useUi();
  const navigate = useNavigate();
  const { hasPermission } = useAuth();
  const canManage = hasPermission("cms.manage");
  const [locale, setLocale] = useState("en");
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState<CmsPage | null>(null);
  const [sections, setSections] = useState<CmsSection[]>([]);

  async function load() {
    setLoading(true);
    try {
      const list = await listPages({ q: "home", locale, per_page: "25" });
      const { rows } = unwrapPaginator<CmsPage>(list);
      const match = rows.find((p) => p.slug === "home" && (p.locale ?? "en") === locale) ?? null;
      if (!match) {
        setPage(null);
        setSections([]);
        return;
      }
      const detail = await getPage(match.id);
      setPage(detail.data.page);
      setSections(
        [...(detail.data.page.sections ?? [])].sort(
          (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0),
        ),
      );
    } catch (err) {
      pushToast({ title: "Homepage load failed", description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void Promise.resolve().then(() => load());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locale]);

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "CMS", to: "/content/cms" }, { label: "Homepage" }]}
        title="Homepage manager"
        description="Manage both draft and published Homepage compositions in the Visual Builder."
        actions={
          <Select label="Locale" value={locale} onChange={(e) => setLocale(e.target.value)}>
            <option value="en">English (en)</option>
            <option value="bn">Bangla (bn)</option>
          </Select>
        }
      />
      {loading ? (
        <div className="surface-panel p-6">
          <Spinner label="Loading homepage…" />
        </div>
      ) : (
        <div className="space-y-3">
          <div className="surface-panel flex flex-wrap items-center justify-between gap-3 p-4">
            {page ? (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{page.title}</span>
                  <StatusBadge status={page.workflow_status ?? page.status} />
                  <span className="text-xs text-muted">
                    {sections.length} section(s) · /{page.slug} ({page.locale})
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link to={`/content/cms/visual/${page.id}`}>
                    <Button>Edit in Visual Builder</Button>
                  </Link>
                  <Button
                    variant="secondary"
                    onClick={() =>
                      void issuePreviewToken(page.id, { locale })
                        .then((res) =>
                          window.open(
                            `${STOREFRONT_URL}/preview/cms?token=${encodeURIComponent(res.data.token)}`,
                            "_blank",
                            "noopener,noreferrer",
                          ),
                        )
                        .catch((err) =>
                          pushToast({ title: "Preview failed", description: errorMessage(err), tone: "error" }),
                        )
                    }
                  >
                    Preview draft
                  </Button>
                </div>
              </>
            ) : (
              <div className="flex w-full flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-muted">No homepage CMS record exists for locale “{locale}”.</p>
                {canManage ? (
                  <Button
                    onClick={() =>
                      void createPage({
                        title: locale === "bn" ? "Homepage (BN)" : "Homepage",
                        slug: "home",
                        locale,
                        template: "home",
                      })
                        .then((res) => navigate(`/content/cms/visual/${res.data.id}`))
                        .catch((err) =>
                          pushToast({ title: "Create failed", description: errorMessage(err), tone: "error" }),
                        )
                    }
                  >
                    Create homepage draft ({locale})
                  </Button>
                ) : null}
              </div>
            )}
          </div>

          {sections.map((s) => (
            <article key={s.key} className="surface-panel flex flex-wrap items-center justify-between gap-2 p-4">
              <div>
                <div className="flex items-center gap-2 text-sm">
                  <span className="font-semibold">{s.key}</span>
                  <StatusBadge status={s.type} />
                  {s.is_enabled === false ? <StatusBadge status="hidden" /> : null}
                </div>
                <p className="mt-1 text-xs text-muted">
                  sort {s.sort_order ?? 0}
                  {s.layout_variant ? ` · ${s.layout_variant}` : ""}
                </p>
              </div>
              {page ? (
                <Link to={`/content/cms/visual/${page.id}`}>
                  <Button variant="ghost" className="text-xs">
                    Edit in Visual Builder →
                  </Button>
                </Link>
              ) : null}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
