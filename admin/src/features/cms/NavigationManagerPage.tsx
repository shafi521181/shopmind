import { useEffect, useState } from "react";
import { PageHeader } from "@/components/commerce/PageHeader";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { useAuth } from "@/context/AuthContext";
import { useUi } from "@/context/UiContext";
import { unwrapList } from "@/lib/api-list";
import { errorMessage } from "@/lib/errors";
import {
  addNavItem,
  deleteNavItem,
  listNavMenus,
  reorderNavItems,
  updateNavItem,
  upsertNavMenu,
  type CmsNavItem,
  type CmsNavMenu,
} from "@/services/cms";

export function NavigationManagerPage() {
  const { pushToast } = useUi();
  const { hasPermission } = useAuth();
  const canManage = hasPermission("cms.manage");
  const [menus, setMenus] = useState<CmsNavMenu[]>([]);
  const [location, setLocation] = useState("header");
  const [name, setName] = useState("Header");
  const [locale, setLocale] = useState("en");
  const [label, setLabel] = useState("");
  const [href, setHref] = useState("/shop");
  const [parentId, setParentId] = useState<string>("");
  const [menuId, setMenuId] = useState<number | null>(null);
  const [publish, setPublish] = useState(false);
  const [editingItem, setEditingItem] = useState<CmsNavItem | null>(null);

  async function load() {
    try {
      const res = await listNavMenus();
      const rows = unwrapList<CmsNavMenu>(res.data);
      setMenus(rows);
      const active = rows.find((m) => m.id === menuId) ?? rows[0];
      if (active) {
        setMenuId(active.id);
        setPublish(Boolean(active.is_published));
        setName(active.name);
        setLocation(active.location);
        setLocale(active.locale ?? "en");
      }
    } catch (err) {
      pushToast({ title: "Navigation load failed", description: errorMessage(err), tone: "error" });
    }
  }

  useEffect(() => {
    void Promise.resolve().then(() => load());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selected = menus.find((m) => m.id === menuId) ?? menus[0];
  const items = [...(selected?.items ?? [])].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
  const roots = items.filter((i) => !i.parent_id);

  function moveItem(index: number, dir: -1 | 1) {
    if (!selected) return;
    const swap = index + dir;
    if (swap < 0 || swap >= items.length) return;
    const next = [...items];
    const a = next[index];
    const b = next[swap];
    if (!a || !b) return;
    next[index] = b;
    next[swap] = a;
    void reorderNavItems(
      selected.id,
      next.map((item, idx) => ({ id: item.id, sort_order: idx, parent_id: item.parent_id ?? null })),
    )
      .then(() => load())
      .catch((err) =>
        pushToast({ title: "Reorder failed", description: errorMessage(err), tone: "error" }),
      );
  }

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Content", to: "/content/cms" }, { label: "Navigation" }]}
        title="Navigation & Mega-Menu manager"
        description="Nested header/footer menus update the storefront chrome when published."
      />
      {canManage ? (
        <div className="surface-panel grid gap-3 p-4 md:grid-cols-5">
          <Select label="Location" value={location} onChange={(e) => setLocation(e.target.value)}>
            <option value="header">header</option>
            <option value="footer">footer</option>
            <option value="mobile">mobile</option>
            <option value="utility">utility</option>
          </Select>
          <Input label="Menu name" value={name} onChange={(e) => setName(e.target.value)} />
          <Select label="Locale" value={locale} onChange={(e) => setLocale(e.target.value)}>
            <option value="en">en</option>
            <option value="bn">bn</option>
          </Select>
          <label className="flex items-end gap-2 pb-2 text-sm">
            <input type="checkbox" checked={publish} onChange={(e) => setPublish(e.target.checked)} />
            Publish to storefront
          </label>
          <div className="flex items-end">
            <Button
              className="w-full"
              onClick={() =>
                void upsertNavMenu({ location, name, locale, is_published: publish })
                  .then(() => {
                    pushToast({ title: "Menu saved", tone: "success" });
                    return load();
                  })
                  .catch((err) =>
                    pushToast({ title: "Menu save failed", description: errorMessage(err), tone: "error" }),
                  )
              }
            >
              Save menu
            </Button>
          </div>
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="surface-panel p-4">
          <h2 className="mb-3 text-sm font-semibold">Menus</h2>
          <ul className="space-y-2 text-sm">
            {menus.map((m) => (
              <li key={m.id}>
                <button
                  type="button"
                  className={`w-full rounded-md px-3 py-2 text-left ${selected?.id === m.id ? "bg-[var(--color-surface-muted)] font-semibold" : ""}`}
                  onClick={() => {
                    setMenuId(m.id);
                    setPublish(Boolean(m.is_published));
                    setName(m.name);
                    setLocation(m.location);
                    setLocale(m.locale ?? "en");
                  }}
                >
                  {m.location} · {m.name} {m.is_published ? "(published)" : "(draft)"}
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="surface-panel space-y-3 p-4">
          <h2 className="text-sm font-semibold">Items {selected ? `· ${selected.location}` : ""}</h2>
          <ul className="divide-y divide-[var(--color-border)] text-sm">
            {items.map((item, idx) => (
              <li
                key={item.id}
                className={`flex flex-wrap items-center justify-between gap-2 py-2 ${
                  item.parent_id ? "pl-5 text-[var(--color-ink-muted)]" : ""
                } ${item.is_enabled === false ? "opacity-50" : ""}`}
              >
                <span>
                  {item.parent_id ? "↳ " : ""}
                  <strong>{item.label}</strong> → {item.link_value}
                </span>
                {canManage ? (
                  <div className="flex gap-1">
                    <Button variant="ghost" className="!px-1.5 !py-0.5 text-xs" onClick={() => moveItem(idx, -1)}>
                      ↑
                    </Button>
                    <Button variant="ghost" className="!px-1.5 !py-0.5 text-xs" onClick={() => moveItem(idx, 1)}>
                      ↓
                    </Button>
                    <Button
                      variant="ghost"
                      className="!px-1.5 !py-0.5 text-xs"
                      onClick={() =>
                        void updateNavItem(item.id, { is_enabled: item.is_enabled === false }).then(() => load())
                      }
                    >
                      {item.is_enabled === false ? "Show" : "Hide"}
                    </Button>
                    <Button
                      variant="ghost"
                      className="!px-1.5 !py-0.5 text-xs"
                      onClick={() => setEditingItem(item)}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      className="!px-1.5 !py-0.5 text-xs text-red-600"
                      onClick={() =>
                        void deleteNavItem(item.id)
                          .then(() => load())
                          .catch((err) =>
                            pushToast({ title: "Delete failed", description: errorMessage(err), tone: "error" }),
                          )
                      }
                    >
                      Del
                    </Button>
                  </div>
                ) : null}
              </li>
            ))}
          </ul>

          {editingItem ? (
            <div className="grid gap-2 rounded-md border border-[var(--color-border)] bg-[var(--color-canvas)] p-3 md:grid-cols-4">
              <Input
                label="Edit label"
                value={editingItem.label}
                onChange={(e) => setEditingItem({ ...editingItem, label: e.target.value })}
              />
              <Input
                label="Edit link"
                value={editingItem.link_value ?? ""}
                onChange={(e) => setEditingItem({ ...editingItem, link_value: e.target.value })}
              />
              <Select
                label="Parent item"
                value={editingItem.parent_id ? String(editingItem.parent_id) : ""}
                onChange={(e) =>
                  setEditingItem({
                    ...editingItem,
                    parent_id: e.target.value ? Number(e.target.value) : null,
                  })
                }
              >
                <option value="">Top level</option>
                {roots
                  .filter((r) => r.id !== editingItem.id)
                  .map((r) => (
                    <option key={r.id} value={String(r.id)}>
                      Child of: {r.label}
                    </option>
                  ))}
              </Select>
              <label className="flex items-end gap-2 pb-2 text-sm">
                <input
                  type="checkbox"
                  checked={editingItem.is_enabled !== false}
                  onChange={(e) =>
                    setEditingItem({ ...editingItem, is_enabled: e.target.checked })
                  }
                />
                Enabled
              </label>
              <div className="flex items-end gap-2 md:col-span-4">
                <Button
                  onClick={() =>
                    void updateNavItem(editingItem.id, {
                      label: editingItem.label,
                      link_value: editingItem.link_value,
                      parent_id: editingItem.parent_id ?? null,
                      is_enabled: editingItem.is_enabled !== false,
                    })
                      .then(() => {
                        setEditingItem(null);
                        pushToast({ title: "Item updated", tone: "success" });
                        return load();
                      })
                      .catch((err) =>
                        pushToast({ title: "Update failed", description: errorMessage(err), tone: "error" }),
                      )
                  }
                >
                  Save
                </Button>
                <Button variant="ghost" onClick={() => setEditingItem(null)}>
                  Cancel
                </Button>
              </div>
            </div>
          ) : null}

          {canManage && selected ? (
            <div className="grid gap-2 border-t border-[var(--color-border)] pt-3 md:grid-cols-2">
              <Input placeholder="Label" value={label} onChange={(e) => setLabel(e.target.value)} />
              <Input placeholder="Link" value={href} onChange={(e) => setHref(e.target.value)} />
              <Select value={parentId} onChange={(e) => setParentId(e.target.value)}>
                <option value="">Top level</option>
                {roots.map((r) => (
                  <option key={r.id} value={String(r.id)}>
                    Child of: {r.label}
                  </option>
                ))}
              </Select>
              <Button
                disabled={!label.trim()}
                onClick={() =>
                  void addNavItem(selected.id, {
                    label: label.trim(),
                    link_type: "url",
                    link_value: href,
                    parent_id: parentId ? Number(parentId) : null,
                    sort_order: items.length,
                  })
                    .then(() => {
                      setLabel("");
                      setParentId("");
                      return load();
                    })
                    .catch((err) =>
                      pushToast({ title: "Item add failed", description: errorMessage(err), tone: "error" }),
                    )
                }
              >
                Add item
              </Button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
