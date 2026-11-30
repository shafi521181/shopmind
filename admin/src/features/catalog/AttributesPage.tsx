import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { PageHeader } from "@/components/commerce/PageHeader";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Input } from "@/components/ui/Input";
import { SearchInput } from "@/components/ui/SearchInput";
import { Select } from "@/components/ui/Select";
import { useUi } from "@/context/UiContext";
import { hasValueList, kindLabel, kindOf, valuesPath } from "@/features/catalog/attributes/attributeKinds";
import { SimpleAttributeForm, type SimpleAttributePayload } from "@/features/catalog/attributes/SimpleAttributeForm";
import { buildListQuery, useServerTable } from "@/hooks/useServerTable";
import { unwrapList } from "@/lib/api-list";
import { errorMessage } from "@/lib/errors";
import { unwrapPaginator } from "@/lib/paginator";
import {
  createAttribute,
  createAttributeGroup,
  deleteAttribute,
  deleteAttributeGroup,
  listAttributeGroups,
  listAttributes,
  updateAttribute,
  type CatalogAttribute,
  type CatalogAttributeGroup,
} from "@/services/catalog";

const MAX_CHIPS = 8;

function ValueChips({ attribute }: { attribute: CatalogAttribute }) {
  if (!hasValueList(attribute)) {
    return <span className="text-xs italic text-muted">{kindLabel(kindOf(attribute))} — typed per product</span>;
  }
  const options = attribute.options ?? [];
  if (options.length === 0) return <span className="text-xs text-muted">No values yet</span>;
  return (
    <ul className="flex flex-wrap gap-1" aria-label={`${attribute.name} values`}>
      {options.slice(0, MAX_CHIPS).map((o) => (
        <li
          key={o.id ?? o.value}
          title={o.is_active === false ? "Disabled" : undefined}
          className={`rounded-full border px-2 py-0.5 text-xs ${
            o.is_active === false
              ? "border-dashed border-[var(--color-border)] text-muted line-through"
              : "border-[var(--color-border)] bg-[var(--color-surface-low)]"
          }`}
        >
          {o.label}
        </li>
      ))}
      {options.length > MAX_CHIPS ? <li className="px-1 text-xs text-muted">+{options.length - MAX_CHIPS} more</li> : null}
    </ul>
  );
}

export function AttributesPage() {
  const { pushToast } = useUi();
  const [groups, setGroups] = useState<CatalogAttributeGroup[]>([]);
  const [groupName, setGroupName] = useState("");
  const [editing, setEditing] = useState<CatalogAttribute | null>(null);
  const [created, setCreated] = useState<CatalogAttribute | null>(null);
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<CatalogAttribute | null>(null);
  const formHeading = useRef<HTMLHeadingElement>(null);

  const table = useServerTable<CatalogAttribute>({
    urlKey: "attributes",
    defaultSort: "name",
    defaultDirection: "asc",
    defaultFilters: { attribute_group_id: "" },
    fetchPage: async (query, signal) => {
      const qs = buildListQuery(query, { paginated: "1" });
      const res = await listAttributes(Object.fromEntries(new URLSearchParams(qs).entries()), { signal });
      return unwrapPaginator<CatalogAttribute>(res);
    },
  });

  async function loadGroups() {
    try {
      const res = await listAttributeGroups();
      setGroups(unwrapList<CatalogAttributeGroup>(res.data));
    } catch {
      /* groups are optional; the list still works without them */
    }
  }

  useEffect(() => {
    void Promise.resolve().then(() => loadGroups());
  }, []);

  function focusForm() {
    requestAnimationFrame(() => {
      formHeading.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
      formHeading.current?.focus();
    });
  }

  function startEdit(attribute: CatalogAttribute) {
    setEditing(attribute);
    setCreated(null);
    setServerError(null);
    focusForm();
  }

  function stopEdit() {
    setEditing(null);
    setServerError(null);
  }

  async function handleSubmit(payload: SimpleAttributePayload): Promise<boolean> {
    setBusy(true);
    setServerError(null);
    try {
      if (editing) {
        await updateAttribute(editing.id, payload);
        pushToast({ title: `“${payload.name}” saved`, tone: "success" });
        setEditing(null);
      } else {
        const res = await createAttribute(payload);
        setCreated(res.data);
        pushToast({ title: `“${res.data.name}” added`, tone: "success" });
      }
      table.reload();
      void loadGroups();
      return true;
    } catch (err) {
      setServerError(errorMessage(err));
      return false;
    } finally {
      setBusy(false);
    }
  }

  const columns: Column<CatalogAttribute>[] = [
    {
      id: "name",
      header: "Attribute name",
      sortable: true,
      className: "w-[30%]",
      cell: (r) => (
        <div className="min-w-0">
          <button
            type="button"
            className="text-left font-semibold text-[var(--color-text-primary)] hover:text-[var(--color-primary)] hover:underline"
            onClick={() => startEdit(r)}
          >
            {r.name}
          </button>
          {r.name_translations?.bn ? (
            <span lang="bn" className="ml-1.5 text-xs text-muted">
              {r.name_translations.bn}
            </span>
          ) : null}
          <div className="mt-0.5 text-xs text-muted">
            {kindLabel(kindOf(r))}
            {r.is_variant_axis ? " · variants" : ""}
            {r.group?.name ? ` · ${r.group.name}` : ""}
            {r.is_active === false ? " · inactive" : ""}
          </div>
        </div>
      ),
    },
    { id: "values", header: "Values", cell: (r) => <ValueChips attribute={r} /> },
    {
      id: "actions",
      header: "Actions",
      className: "w-[1%] whitespace-nowrap",
      cell: (r) => (
        <div className="flex flex-wrap gap-1.5">
          <Button size="sm" variant="secondary" onClick={() => startEdit(r)} aria-label={`Edit ${r.name}`}>
            Edit
          </Button>
          {hasValueList(r) ? (
            <Link
              to={valuesPath(r.id)}
              aria-label={`Manage values for ${r.name}`}
              className="inline-flex items-center rounded-[var(--radius-md)] bg-[var(--color-primary)] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[var(--color-primary-hover)]"
            >
              Manage values
            </Link>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Catalog", to: "/commerce/catalog/products" }, { label: "Attributes" }]}
        title="Attributes"
        description="Create attributes such as Color, Size or Fabric, then add their values. The product editor uses them for specifications and variants."
        actions={
          <Button variant="secondary" onClick={() => table.reload()}>
            Refresh
          </Button>
        }
      />

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(300px,360px)]">
        <section className="surface-panel min-w-0 space-y-3 p-4" aria-labelledby="attribute-list-title">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 id="attribute-list-title" className="text-sm font-semibold">
              All attributes <span className="font-normal text-muted">({table.meta.total})</span>
            </h2>
            <div className="flex w-full flex-wrap gap-2 sm:w-auto">
              <SearchInput
                label="Search attributes"
                name="attribute-search"
                value={table.search}
                onChange={(e) => table.setSearch(e.target.value)}
                placeholder="Name, code or value"
              />
              {groups.length ? (
                <Select
                  label="Group"
                  value={table.filters.attribute_group_id}
                  onChange={(e) => table.setFilter("attribute_group_id", e.target.value)}
                >
                  <option value="">All groups</option>
                  {groups.map((g) => (
                    <option key={g.id} value={String(g.id)}>
                      {g.name}
                    </option>
                  ))}
                </Select>
              ) : null}
            </div>
          </div>
          <DataTable
            columns={columns}
            rows={table.rows}
            rowKey={(r) => r.id}
            loading={table.loading}
            error={table.error}
            onRetry={table.reload}
            emptyTitle={table.search ? "No attributes match your search" : "No attributes yet"}
            emptyDescription={table.search ? "Try another name or value." : "Add your first attribute with the “Add new attribute” form."}
            server={{
              page: table.meta.current_page,
              pageCount: table.meta.last_page,
              total: table.meta.total,
              pageSize: table.perPage,
              sort: table.sort,
              direction: table.direction,
              onPageChange: table.setPage,
              onPageSizeChange: table.setPerPage,
              onSortChange: table.toggleSort,
              pageSizes: table.pageSizes,
            }}
          />
        </section>

        <aside className="space-y-4 xl:sticky xl:top-4">
          <section className="surface-panel space-y-3 p-4" aria-labelledby="attribute-form-title">
            <div className="flex items-center justify-between gap-2">
              <h2 id="attribute-form-title" ref={formHeading} tabIndex={-1} className="text-sm font-semibold outline-none">
                {editing ? `Edit attribute · ${editing.name}` : "Add new attribute"}
              </h2>
              {editing && hasValueList(editing) ? (
                <Link to={valuesPath(editing.id)} className="text-xs font-semibold text-[var(--color-primary)] hover:underline">
                  Manage values →
                </Link>
              ) : null}
            </div>
            {created && !editing ? (
              <div role="status" className="rounded-[var(--radius-md)] border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                “{created.name}” was added.{" "}
                {hasValueList(created) ? (
                  <Link to={valuesPath(created.id)} className="font-semibold underline">
                    Add its values →
                  </Link>
                ) : null}
              </div>
            ) : null}
            <SimpleAttributeForm
              key={editing ? `edit-${editing.id}` : "create"}
              mode={editing ? "edit" : "create"}
              initial={editing}
              groups={groups}
              existingNames={table.rows.map((r) => ({ id: r.id, name: r.name }))}
              busy={busy}
              serverError={serverError}
              onSubmit={handleSubmit}
              onCancel={editing ? stopEdit : undefined}
              onDelete={editing ? () => setPendingDelete(editing) : undefined}
            />
          </section>

          <section className="surface-panel space-y-2 p-4" aria-labelledby="attribute-groups-title">
            <h2 id="attribute-groups-title" className="text-sm font-semibold">
              Attribute groups <span className="font-normal text-muted">(optional)</span>
            </h2>
            {groups.length ? (
              <ul className="flex flex-wrap gap-1.5">
                {groups.map((g) => (
                  <li key={g.id} className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-border)] px-2.5 py-0.5 text-xs">
                    {g.name} <span className="text-muted">({g.attributes_count ?? 0})</span>
                    <button
                      type="button"
                      aria-label={`Delete group ${g.name}`}
                      className="text-[var(--color-danger)]"
                      onClick={() =>
                        void deleteAttributeGroup(g.id)
                          .then(() => loadGroups())
                          .catch((err) => pushToast({ title: "Delete group failed", description: errorMessage(err), tone: "error" }))
                      }
                    >
                      ×
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-muted">Groups organise long attribute lists (e.g. Display, Apparel).</p>
            )}
            <form
              className="flex items-end gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const name = groupName.trim();
                if (!name) return;
                void createAttributeGroup({ name })
                  .then(() => {
                    setGroupName("");
                    pushToast({ title: "Group created", tone: "success" });
                    return loadGroups();
                  })
                  .catch((err) => pushToast({ title: "Group failed", description: errorMessage(err), tone: "error" }));
              }}
            >
              <Input label="New group" className="flex-1" value={groupName} onChange={(e) => setGroupName(e.target.value)} />
              <Button type="submit" variant="secondary" disabled={!groupName.trim()}>
                Add group
              </Button>
            </form>
          </section>
        </aside>
      </div>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete attribute?"
        message={`Delete “${pendingDelete?.name ?? ""}” and its values? Attributes used by products can't be deleted — set them inactive instead.`}
        danger
        confirmLabel="Delete"
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          const target = pendingDelete;
          if (!target) return;
          void deleteAttribute(target.id)
            .then(() => {
              setPendingDelete(null);
              if (editing?.id === target.id) setEditing(null);
              pushToast({ title: `“${target.name}” deleted`, tone: "success" });
              table.reload();
            })
            .catch((err) => {
              setPendingDelete(null);
              pushToast({ title: "Delete failed", description: errorMessage(err), tone: "error" });
            });
        }}
      />
    </div>
  );
}
