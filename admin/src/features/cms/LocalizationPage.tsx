import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Select } from "@/components/ui/Select";
import { useUi } from "@/context/UiContext";
import { unwrapList } from "@/lib/api-list";
import { errorMessage } from "@/lib/errors";
import { listArticles, listPages, type CmsArticle, type CmsPage } from "@/services/cms";

export function LocalizationPage() {
  const { pushToast } = useUi();
  const [locale, setLocale] = useState("en");
  const [pages, setPages] = useState<CmsPage[]>([]);
  const [articles, setArticles] = useState<CmsArticle[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void Promise.resolve()
      .then(async () => {
        if (!active) return;
        setLoading(true);
        const [p, a] = await Promise.all([listPages({ locale, per_page: "50" }), listArticles({ locale })]);
        if (!active) return;
        setPages(unwrapList<CmsPage>(p.data));
        setArticles(unwrapList<CmsArticle>(a.data));
      })
      .catch((err) => {
        if (active) pushToast({ title: "Localization load failed", description: errorMessage(err), tone: "error" });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [locale, pushToast]);

  const pageCols: Column<CmsPage>[] = [
    {
      id: "title",
      header: "Page",
      cell: (r) => (
        <Link className="font-medium text-[var(--color-primary)] hover:underline" to={`/content/cms/visual/${r.id}`}>
          {r.title}
        </Link>
      ),
    },
    { id: "slug", header: "Slug", cell: (r) => `/${r.slug}` },
    { id: "locale", header: "Locale", cell: (r) => r.locale ?? "—" },
    { id: "status", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
  ];
  const articleCols: Column<CmsArticle>[] = [
    { id: "title", header: "Article", cell: (r) => r.title },
    { id: "locale", header: "Locale", cell: (r) => r.locale ?? "—" },
    { id: "status", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "CMS", to: "/content/cms" }, { label: "Localization" }]}
        title="Localization"
        description="en / bn content inventory by locale. Publish each locale independently."
        actions={
          <Select label="Locale" value={locale} onChange={(e) => setLocale(e.target.value)}>
            <option value="en">English (en)</option>
            <option value="bn">Bangla (bn)</option>
          </Select>
        }
      />
      <h2 className="text-sm font-semibold">Pages ({locale})</h2>
      <DataTable columns={pageCols} rows={pages} rowKey={(r) => r.id} loading={loading} />
      <h2 className="text-sm font-semibold">Articles ({locale})</h2>
      <DataTable columns={articleCols} rows={articles} rowKey={(r) => r.id} loading={loading} />
    </div>
  );
}
