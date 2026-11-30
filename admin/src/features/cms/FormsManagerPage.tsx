import { useEffect, useState } from "react";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { useAuth } from "@/context/AuthContext";
import { useUi } from "@/context/UiContext";
import { unwrapList } from "@/lib/api-list";
import { errorMessage } from "@/lib/errors";
import {
  handleFormSubmission,
  listForms,
  listFormSubmissions,
  upsertForm,
  type CmsFormDefinition,
} from "@/services/cms";

type FormFieldDraft = { name: string; type: string; required: boolean };

export function FormsManagerPage() {
  const { pushToast } = useUi();
  const { hasPermission } = useAuth();
  const canManage = hasPermission("cms.manage");
  const [rows, setRows] = useState<CmsFormDefinition[]>([]);
  const [key, setKey] = useState("contact");
  const [name, setName] = useState("Contact");
  const [fields, setFields] = useState<FormFieldDraft[]>([
    { name: "email", type: "email", required: true },
    { name: "message", type: "textarea", required: true },
  ]);
  const [submissionsFor, setSubmissionsFor] = useState<CmsFormDefinition | null>(null);
  const [submissions, setSubmissions] = useState<Array<Record<string, unknown>>>([]);

  async function load() {
    try {
      const res = await listForms();
      setRows(unwrapList<CmsFormDefinition>(res.data));
    } catch (err) {
      pushToast({ title: "Forms load failed", description: errorMessage(err), tone: "error" });
    }
  }

  useEffect(() => {
    void Promise.resolve().then(() => load());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function openSubmissions(def: CmsFormDefinition) {
    setSubmissionsFor(def);
    try {
      const res = await listFormSubmissions(def.id);
      setSubmissions(unwrapList<Record<string, unknown>>(res.data));
    } catch (err) {
      pushToast({ title: "Submissions load failed", description: errorMessage(err), tone: "error" });
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Content", to: "/content/cms" }, { label: "Forms" }]}
        title="Form manager & submissions"
        description="Configure dynamic form fields and triage public submissions."
      />
      {canManage ? (
        <div className="surface-panel space-y-3 p-4">
          <div className="grid gap-3 md:grid-cols-2">
            <Input label="Form key" value={key} onChange={(e) => setKey(e.target.value)} />
            <Input label="Display name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold uppercase text-muted">
              <span>Fields</span>
              <Button
                variant="secondary"
                className="!px-2 !py-0.5 text-xs"
                onClick={() => setFields([...fields, { name: "", type: "text", required: false }])}
              >
                + Add field
              </Button>
            </div>
            {fields.map((f, idx) => (
              <div key={idx} className="grid gap-2 md:grid-cols-4">
                <Input
                  placeholder="Field name"
                  value={f.name}
                  onChange={(e) => {
                    const next = [...fields];
                    next[idx] = { ...f, name: e.target.value };
                    setFields(next);
                  }}
                />
                <Select
                  value={f.type}
                  onChange={(e) => {
                    const next = [...fields];
                    next[idx] = { ...f, type: e.target.value };
                    setFields(next);
                  }}
                >
                  <option value="text">text</option>
                  <option value="email">email</option>
                  <option value="textarea">textarea</option>
                  <option value="number">number</option>
                </Select>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={f.required}
                    onChange={(e) => {
                      const next = [...fields];
                      next[idx] = { ...f, required: e.target.checked };
                      setFields(next);
                    }}
                  />
                  Required
                </label>
                <Button
                  variant="ghost"
                  onClick={() => setFields(fields.filter((_, i) => i !== idx))}
                >
                  Remove
                </Button>
              </div>
            ))}
          </div>
          <Button
            onClick={() =>
              void upsertForm({
                key,
                name,
                fields: fields.filter((f) => f.name.trim()),
                settings: { honeypot_field: "website" },
                is_enabled: true,
              })
                .then(() => {
                  pushToast({ title: "Form saved", tone: "success" });
                  return load();
                })
                .catch((err) =>
                  pushToast({ title: "Form save failed", description: errorMessage(err), tone: "error" }),
                )
            }
          >
            Save form
          </Button>
        </div>
      ) : null}

      <div className="surface-panel divide-y divide-[var(--color-border)]">
        {rows.length === 0 ? (
          <p className="p-4 text-sm text-[var(--color-ink-muted)]">No forms defined.</p>
        ) : (
          rows.map((f) => (
            <div key={f.id} className="flex flex-wrap items-center justify-between gap-2 p-4 text-sm">
              <div>
                <div className="font-medium">
                  {f.name} · {f.key}
                </div>
                <div className="text-[var(--color-ink-muted)]">
                  {(f.fields ?? []).map((field) => String(field.name)).join(", ")}
                </div>
              </div>
              <div className="flex gap-2">
                {canManage ? (
                  <Button
                    variant="ghost"
                    className="text-xs"
                    onClick={() => {
                      setKey(f.key);
                      setName(f.name);
                      setFields(
                        (f.fields ?? []).map((x) => ({
                          name: String(x.name ?? ""),
                          type: String(x.type ?? "text"),
                          required: Boolean(x.required),
                        })),
                      );
                    }}
                  >
                    Load into editor
                  </Button>
                ) : null}
                <Button variant="secondary" className="text-xs" onClick={() => void openSubmissions(f)}>
                  View submissions
                </Button>
              </div>
            </div>
          ))
        )}
      </div>

      {submissionsFor ? (
        <div className="surface-panel space-y-3 p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">
              Submissions · {submissionsFor.name} ({submissions.length})
            </h2>
            <Button variant="ghost" onClick={() => setSubmissionsFor(null)}>
              Close
            </Button>
          </div>
          {submissions.length === 0 ? (
            <p className="text-sm text-muted">No submissions yet.</p>
          ) : (
            submissions.map((s) => (
              <div
                key={String(s.id)}
                className="flex flex-wrap items-start justify-between gap-2 rounded border border-[var(--color-border)] p-3 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <StatusBadge status={String(s.status ?? "new")} />
                    <span className="text-muted">{String(s.source_page ?? "")}</span>
                  </div>
                  <pre className="whitespace-pre-wrap text-xs">{JSON.stringify(s.payload, null, 2)}</pre>
                </div>
                {canManage && s.status !== "handled" ? (
                  <Button
                    variant="secondary"
                    className="text-xs"
                    onClick={() =>
                      void handleFormSubmission(Number(s.id), "handled").then(() =>
                        openSubmissions(submissionsFor),
                      )
                    }
                  >
                    Mark handled
                  </Button>
                ) : null}
              </div>
            ))
          )}
        </div>
      ) : null}
    </div>
  );
}
