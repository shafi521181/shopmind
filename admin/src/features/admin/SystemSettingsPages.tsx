import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Input } from "@/components/ui/Input";
import { AdminImageField } from "@/components/media/AdminImageField";
import { KpiCard } from "@/components/ui/KpiCard";
import { Select } from "@/components/ui/Select";
import { Spinner } from "@/components/ui/Spinner";
import { useAuth } from "@/context/AuthContext";
import { useUi } from "@/context/UiContext";
import { useHashScroll } from "@/hooks/useHashScroll";
import { unwrapList } from "@/lib/api-list";
import { errorMessage } from "@/lib/errors";
import { formatCount } from "@/lib/money";
import { unwrapPaginator, type ServerMeta } from "@/lib/paginator";
import {
  fetchMailReadiness,
  fetchPrivacyControls,
  fetchSystemHealth,
  listConfigRevisions,
  listFeatureFlags,
  listNotificationLogs,
  listNotificationTemplates,
  listRetentionPolicies,
  listSettings,
  rollbackRevision,
  updateFeatureFlag,
  upsertNotificationTemplate,
  upsertRetentionPolicy,
  upsertSetting,
  type MailReadinessReport,
} from "@/services/governance";

type SettingRow = {
  id?: number;
  group: string;
  key: string;
  value: unknown;
  updated_at?: string;
};

function readSettingStr(rows: SettingRow[], group: string, key: string, fallback = ""): string {
  const found = rows.find((r) => r.group === group && r.key === key);
  if (!found || found.value == null) return fallback;
  if (typeof found.value === "string" || typeof found.value === "number" || typeof found.value === "boolean") {
    return String(found.value);
  }
  if (typeof found.value === "object") {
    const obj = found.value as Record<string, unknown>;
    if ("value" in obj) return String(obj.value ?? fallback);
    if ("name" in obj) return String(obj.name ?? fallback);
  }
  return JSON.stringify(found.value);
}

function readSettingBool(rows: SettingRow[], group: string, key: string, fallback: boolean): boolean {
  const found = rows.find((r) => r.group === group && r.key === key);
  if (!found || found.value == null) return fallback;
  if (typeof found.value === "boolean") return found.value;
  return String(found.value).toLowerCase() === "true" || String(found.value) === "1";
}

export function GeneralSettingsPage() {
  const { pushToast } = useUi();
  const [rows, setRows] = useState<SettingRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [storeName, setStoreName] = useState("ShopMind AI");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [address, setAddress] = useState("");

  const [lowStockThreshold, setLowStockThreshold] = useState("5");
  const [allowBackorders, setAllowBackorders] = useState(false);
  const [autoCancelMinutes, setAutoCancelMinutes] = useState("60");
  const [invoicePrefix, setInvoicePrefix] = useState("INV-");

  const [seoTitle, setSeoTitle] = useState("ShopMind AI — Premium Shopping");
  const [seoDesc, setSeoDesc] = useState("");
  const [robotsPolicy, setRobotsPolicy] = useState("index,follow");
  const [sitemapEnabled, setSitemapEnabled] = useState(true);

  const [customGroup, setCustomGroup] = useState("store");
  const [customKey, setCustomKey] = useState("");
  const [customVal, setCustomVal] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listSettings();
      const list = unwrapList<SettingRow>(res.data);
      setRows(list);
      setStoreName(readSettingStr(list, "store", "name", readSettingStr(list, "store", "business_name", "ShopMind AI")));
      setContactEmail(readSettingStr(list, "store", "contact_email", ""));
      setContactPhone(readSettingStr(list, "store", "contact_phone", ""));
      setLogoUrl(readSettingStr(list, "store", "logo_url", ""));
      setAddress(readSettingStr(list, "store", "address", ""));
      setLowStockThreshold(readSettingStr(list, "inventory", "low_stock_threshold", "5"));
      setAllowBackorders(readSettingBool(list, "inventory", "allow_backorders", false));
      setAutoCancelMinutes(readSettingStr(list, "commerce", "auto_cancel_unpaid_minutes", "60"));
      setInvoicePrefix(readSettingStr(list, "commerce", "invoice_prefix", "INV-"));
      setSeoTitle(readSettingStr(list, "seo", "default_title", "ShopMind AI"));
      setSeoDesc(readSettingStr(list, "seo", "default_description", ""));
      setRobotsPolicy(readSettingStr(list, "seo", "robots_policy", "index,follow"));
      setSitemapEnabled(readSettingBool(list, "seo", "sitemap_enabled", true));
    } catch (err) {
      pushToast({ title: "Settings load failed", description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);
  useHashScroll(!loading);

  async function saveBatch(items: Array<{ group: string; key: string; value: unknown }>, label: string) {
    setSaving(true);
    try {
      for (const item of items) {
        await upsertSetting({ ...item, note: `${label} updated via Admin` });
      }
      pushToast({ title: `${label} saved`, tone: "success" });
      await load();
    } catch (err) {
      pushToast({ title: "Save failed", description: errorMessage(err), tone: "error" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Settings" }]}
        title="System & store settings"
        description="Authoritative business configuration stored in versioned settings. Environment secrets remain server-env only."
      />

      {loading ? (
        <div className="surface-panel p-6">
          <Spinner label="Loading settings…" />
        </div>
      ) : (
        <>
          <form
            id="store-profile"
            className="surface-panel scroll-mt-24 space-y-3 p-4"
            onSubmit={(e) => {
              e.preventDefault();
              void saveBatch(
                [
                  { group: "store", key: "name", value: storeName },
                  { group: "store", key: "contact_email", value: contactEmail },
                  { group: "store", key: "contact_phone", value: contactPhone },
                  { group: "store", key: "logo_url", value: logoUrl },
                  { group: "store", key: "address", value: address },
                ],
                "Store identity",
              );
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">Store profile & contact</h2>
              <Button type="submit" disabled={saving}>
                Save store profile
              </Button>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <Input label="Store name" value={storeName} onChange={(e) => setStoreName(e.target.value)} required />
              <Input label="Support email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} />
              <Input label="Support phone" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} />
              <AdminImageField label="Store logo" value={logoUrl} onChange={(next) => setLogoUrl(next ?? "")} aspect="square" />
              <div className="md:col-span-2">
                <Input label="Business address" value={address} onChange={(e) => setAddress(e.target.value)} />
              </div>
            </div>
          </form>

          <form
            id="commerce-defaults"
            className="surface-panel scroll-mt-24 space-y-3 p-4"
            onSubmit={(e) => {
              e.preventDefault();
              void saveBatch(
                [
                  { group: "inventory", key: "low_stock_threshold", value: Number(lowStockThreshold || 5) },
                  { group: "inventory", key: "allow_backorders", value: allowBackorders },
                  { group: "commerce", key: "auto_cancel_unpaid_minutes", value: Number(autoCancelMinutes || 60) },
                  { group: "commerce", key: "invoice_prefix", value: invoicePrefix },
                ],
                "Orders & inventory",
              );
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">Order & inventory defaults</h2>
              <Button type="submit" disabled={saving}>
                Save commerce defaults
              </Button>
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              <Input
                label="Low stock alert threshold"
                type="number"
                min={0}
                value={lowStockThreshold}
                onChange={(e) => setLowStockThreshold(e.target.value)}
              />
              <Input
                label="Unpaid order auto-cancel (mins)"
                type="number"
                min={5}
                value={autoCancelMinutes}
                onChange={(e) => setAutoCancelMinutes(e.target.value)}
              />
              <Input
                label="Invoice number prefix"
                value={invoicePrefix}
                onChange={(e) => setInvoicePrefix(e.target.value)}
              />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={allowBackorders}
                onChange={(e) => setAllowBackorders(e.target.checked)}
              />
              Allow backorders when available warehouse stock reaches zero
            </label>
          </form>

          <form
            id="seo-indexing"
            className="surface-panel scroll-mt-24 space-y-3 p-4"
            onSubmit={(e) => {
              e.preventDefault();
              void saveBatch(
                [
                  { group: "seo", key: "default_title", value: seoTitle },
                  { group: "seo", key: "default_description", value: seoDesc },
                  { group: "seo", key: "robots_policy", value: robotsPolicy },
                  { group: "seo", key: "sitemap_enabled", value: sitemapEnabled },
                ],
                "SEO defaults",
              );
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">Storefront SEO & indexing defaults</h2>
              <Button type="submit" disabled={saving}>
                Save SEO defaults
              </Button>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <Input label="Default meta title" value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} />
              <Select label="Robots policy" value={robotsPolicy} onChange={(e) => setRobotsPolicy(e.target.value)}>
                <option value="index,follow">index,follow (Public)</option>
                <option value="noindex,nofollow">noindex,nofollow (Staging / blocked)</option>
              </Select>
              <div className="md:col-span-2">
                <Input label="Default meta description" value={seoDesc} onChange={(e) => setSeoDesc(e.target.value)} />
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={sitemapEnabled}
                onChange={(e) => setSitemapEnabled(e.target.checked)}
              />
              Publish public XML sitemap at `/sitemap.xml`
            </label>
          </form>

          <form
            className="surface-panel flex flex-wrap items-end gap-2 p-4"
            onSubmit={(e) => {
              e.preventDefault();
              let parsed: unknown = customVal;
              try {
                parsed = JSON.parse(customVal);
              } catch {
                /* keep raw string */
              }
              void saveBatch([{ group: customGroup, key: customKey, value: parsed }], "Custom setting").then(() => {
                setCustomKey("");
                setCustomVal("");
              });
            }}
          >
            <Input label="Group" value={customGroup} onChange={(e) => setCustomGroup(e.target.value)} required />
            <Input label="Key" value={customKey} onChange={(e) => setCustomKey(e.target.value)} required />
            <Input label="Value (text or JSON)" value={customVal} onChange={(e) => setCustomVal(e.target.value)} required />
            <Button type="submit" variant="secondary">Upsert key</Button>
          </form>

          <section className="space-y-2">
            <h2 className="text-sm font-semibold">Persisted configuration keys</h2>
            <DataTable
              columns={[
                { id: "group", header: "Group", cell: (r) => <Badge tone="neutral">{r.group}</Badge> },
                { id: "key", header: "Key", cell: (r) => <span className="font-mono text-xs">{r.key}</span> },
                {
                  id: "val",
                  header: "Value",
                  cell: (r) =>
                    typeof r.value === "object" ? JSON.stringify(r.value) : String(r.value ?? "—"),
                },
              ]}
              rows={rows}
              rowKey={(r) => `${r.group}.${r.key}`}
            />
          </section>
        </>
      )}
    </div>
  );
}

export function NotificationTemplatesPage() {
  const { pushToast } = useUi();
  const [templates, setTemplates] = useState<Array<Record<string, unknown>>>([]);
  const [logs, setLogs] = useState<Array<Record<string, unknown>>>([]);
  const [logMeta, setLogMeta] = useState<ServerMeta | null>(null);
  const [logPage, setLogPage] = useState(1);
  const [health, setHealth] = useState<Record<string, unknown> | null>(null);
  const [mailReadiness, setMailReadiness] = useState<MailReadinessReport | null>(null);
  const [loading, setLoading] = useState(true);

  const [code, setCode] = useState("order.confirmed");
  const [channel, setChannel] = useState("mail");
  const [locale, setLocale] = useState("en");
  const [subject, setSubject] = useState("Order confirmed");
  const [body, setBody] = useState("Your order {{order_number}} is confirmed.");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [tRes, lRes, hRes, mRes] = await Promise.all([
        listNotificationTemplates(),
        listNotificationLogs({ page: String(logPage) }),
        fetchSystemHealth(),
        fetchMailReadiness().catch(() => null),
      ]);
      setTemplates(unwrapList(tRes.data));
      const lp = unwrapPaginator<Record<string, unknown>>(lRes);
      setLogs(lp.rows);
      setLogMeta(lp.meta);
      setHealth(hRes.data);
      setMailReadiness(mRes?.data ?? null);
    } catch (err) {
      pushToast({ title: "Notifications load failed", description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [logPage, pushToast]);

  useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);
  useHashScroll(!loading);

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Settings", to: "/admin/settings" }, { label: "Notifications" }]}
        title="Notifications & communications"
        description="Channel provider status, multi-locale notification templates, and verifiable customer delivery logs. SMTP passwords stay in server env."
      />

      {mailReadiness ? (
        <div className="surface-panel space-y-2 p-4 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold">Mail readiness</span>
            <Badge tone="warn">LIVE_VERIFIED never auto-claimed</Badge>
            <Badge>{mailReadiness.accuracy_status}</Badge>
            {mailReadiness.bounce_complaint_webhooks && !mailReadiness.bounce_complaint_webhooks.implemented ? (
              <Badge tone="warn">No bounce webhooks</Badge>
            ) : null}
          </div>
          <ul className="flex flex-wrap gap-2">
            {mailReadiness.streams.map((s) => (
              <li key={s.code}>
                <Badge
                  tone={
                    s.readiness === "AUTHORIZED"
                      ? "success"
                      : s.readiness === "CONFIGURED"
                        ? "warn"
                        : "neutral"
                  }
                >
                  {s.label}: {s.readiness}
                  {s.marketing ? " (marketing)" : " (transactional)"}
                </Badge>
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted">{mailReadiness.secrets_note}</p>
        </div>
      ) : null}

      {health ? (
        <div id="channels" className="grid scroll-mt-24 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            label="Email channel"
            value={health.mail_configured ? "Configured" : `Log / Unconfigured (${String(health.mail_mailer ?? "log")})`}
            hint="SMTP keys stay in server .env"
          />
          <KpiCard
            label="SMS gateway"
            value={health.sms_configured ? "Configured" : "Not configured"}
          />
          <KpiCard
            label="WhatsApp Business"
            value={health.whatsapp_configured ? "Configured" : "Not configured"}
          />
          <KpiCard
            label="Failed webhook deliveries"
            value={formatCount(Number(health.failed_webhook_deliveries ?? 0))}
          />
        </div>
      ) : null}

      <form
        className="surface-panel grid gap-3 p-4 md:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          void upsertNotificationTemplate({ code, channel, locale, subject, body })
            .then(() => {
              pushToast({ title: "Template saved", tone: "success" });
              return load();
            })
            .catch((err) =>
              pushToast({ title: "Save failed", description: errorMessage(err), tone: "error" }),
            );
        }}
      >
        <h2 className="md:col-span-2 text-sm font-semibold">Edit or create notification template</h2>
        <Input label="Template code" value={code} onChange={(e) => setCode(e.target.value)} required />
        <Select label="Channel" value={channel} onChange={(e) => setChannel(e.target.value)}>
          <option value="mail">Mail</option>
          <option value="sms">SMS</option>
          <option value="push">Push</option>
          <option value="in_app">In-app</option>
        </Select>
        <Input label="Locale" value={locale} onChange={(e) => setLocale(e.target.value)} required />
        <Input label="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} />
        <div className="md:col-span-2">
          <Input label="Body" value={body} onChange={(e) => setBody(e.target.value)} required />
        </div>
        <div className="md:col-span-2">
          <Button type="submit">Save template</Button>
        </div>
      </form>

      <section className="space-y-2">
        <h3 className="text-sm font-semibold">Saved templates</h3>
        <DataTable
          columns={[
            { id: "code", header: "Code", cell: (r) => <span className="font-mono text-xs">{String(r.code)}</span> },
            { id: "channel", header: "Channel", cell: (r) => <Badge tone="neutral">{String(r.channel)}</Badge> },
            { id: "locale", header: "Locale", cell: (r) => String(r.locale) },
            { id: "subject", header: "Subject", cell: (r) => String(r.subject ?? "—") },
            {
              id: "load",
              header: "",
              cell: (r) => (
                <Button
                  variant="ghost"
                  className="!px-2 !py-1 text-xs"
                  onClick={() => {
                    setCode(String(r.code ?? ""));
                    setChannel(String(r.channel ?? "mail"));
                    setLocale(String(r.locale ?? "en"));
                    setSubject(String(r.subject ?? ""));
                    setBody(String(r.body ?? ""));
                  }}
                >
                  Edit
                </Button>
              ),
            },
          ]}
          rows={templates}
          rowKey={(r) => `${r.id ?? `${r.code}-${r.channel}-${r.locale}`}`}
          loading={loading}
        />
      </section>

      <section id="delivery-logs" className="scroll-mt-24 space-y-2">
        <h3 className="text-sm font-semibold">Notification delivery & failure log</h3>
        <DataTable
          columns={[
            { id: "id", header: "Log", cell: (r) => `#${String(r.id)}` },
            { id: "ch", header: "Channel", cell: (r) => String(r.channel ?? "—") },
            { id: "code", header: "Template", cell: (r) => String(r.template_code ?? r.event_type ?? "—") },
            { id: "st", header: "Status", cell: (r) => <StatusBadge status={String(r.status ?? "—")} /> },
            {
              id: "rec",
              header: "Recipient",
              cell: (r) => {
                const u = r.user as { email?: string } | undefined;
                return String(u?.email ?? r.recipient ?? r.user_id ?? "—");
              },
            },
            {
              id: "when",
              header: "Logged",
              cell: (r) => (r.created_at ? new Date(String(r.created_at)).toLocaleString() : "—"),
            },
          ]}
          rows={logs}
          rowKey={(r) => String(r.id)}
          loading={loading}
          server={
            logMeta
              ? {
                  page: logMeta.current_page,
                  pageCount: logMeta.last_page,
                  total: logMeta.total,
                  pageSize: logMeta.per_page,
                  onPageChange: setLogPage,
                }
              : undefined
          }
          emptyTitle="No notification logs recorded"
          emptyDescription="Outbound email/SMS/in-app logs appear here once dispatches occur."
        />
      </section>
    </div>
  );
}

export function LocalizationSettingsPage() {
  const { pushToast } = useUi();
  const [currency, setCurrency] = useState("BDT");
  const [timezone, setTimezone] = useState("Asia/Dhaka");
  const [locale, setLocale] = useState("en");

  useEffect(() => {
    void listSettings({ group: "store" })
      .then((res) => {
        const rows = unwrapList<Record<string, unknown>>(res.data);
        const cur = rows.find((r) => r.key === "default_currency");
        const tz = rows.find((r) => r.key === "timezone");
        const loc = rows.find((r) => r.key === "default_locale");
        if (cur && typeof cur.value === "object" && cur.value && "code" in (cur.value as object)) {
          setCurrency(String((cur.value as { code: string }).code));
        }
        if (tz && typeof tz.value === "object" && tz.value && "tz" in (tz.value as object)) {
          setTimezone(String((tz.value as { tz: string }).tz));
        }
        if (loc && typeof loc.value === "object" && loc.value && "locale" in (loc.value as object)) {
          setLocale(String((loc.value as { locale: string }).locale));
        }
      })
      .catch(() => undefined);
  }, []);

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Settings", to: "/admin/settings" }, { label: "Localization" }]}
        title="Localization, currency & timezone"
        description="Bangladesh-first defaults (BDT integer minor units, Asia/Dhaka). Currency changes do not rewrite historical order prices."
      />
      <form
        className="surface-panel flex flex-wrap items-end gap-3 p-4"
        onSubmit={(e) => {
          e.preventDefault();
          void Promise.all([
            upsertSetting({ group: "store", key: "default_currency", value: { code: currency, fraction_digits: 2 } }),
            upsertSetting({ group: "store", key: "timezone", value: { tz: timezone } }),
            upsertSetting({ group: "store", key: "default_locale", value: { locale } }),
          ])
            .then(() => pushToast({ title: "Locale settings saved", tone: "success" }))
            .catch((err) =>
              pushToast({ title: "Save failed", description: errorMessage(err), tone: "error" }),
            );
        }}
      >
        <Select label="Default currency" value={currency} onChange={(e) => setCurrency(e.target.value)}>
          <option value="BDT">BDT (Bangladeshi Taka)</option>
          <option value="USD">USD</option>
        </Select>
        <Input label="Timezone" value={timezone} onChange={(e) => setTimezone(e.target.value)} />
        <Select label="Default locale" value={locale} onChange={(e) => setLocale(e.target.value)}>
          <option value="en">English (en)</option>
          <option value="bn">Bangla (bn)</option>
        </Select>
        <Button type="submit">Save locale rules</Button>
      </form>
    </div>
  );
}

export function RetentionPage() {
  const { pushToast } = useUi();
  const [rows, setRows] = useState<Array<Record<string, unknown>>>([]);
  const [loading, setLoading] = useState(true);
  const [code, setCode] = useState("audit_events");
  const [label, setLabel] = useState("Audit retention");
  const [days, setDays] = useState(365);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listRetentionPolicies();
      setRows(unwrapList(res.data));
    } catch (err) {
      pushToast({ title: "Retention failed", description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Settings", to: "/admin/settings" }, { label: "Retention" }]}
        title="Data retention policies"
        description="Retention windows for audit, telemetry, and operational records."
      />
      <form
        className="surface-panel flex flex-wrap items-end gap-3 p-4"
        onSubmit={(e) => {
          e.preventDefault();
          void upsertRetentionPolicy({
            code,
            label,
            resource: code,
            retain_days: days,
            is_active: true,
          })
            .then(() => {
              pushToast({ title: "Policy saved", tone: "success" });
              return load();
            })
            .catch((err) =>
              pushToast({ title: "Save failed", description: errorMessage(err), tone: "error" }),
            );
        }}
      >
        <Input label="Code" value={code} onChange={(e) => setCode(e.target.value)} required />
        <Input label="Label" value={label} onChange={(e) => setLabel(e.target.value)} required />
        <Input
          label="Retain days"
          type="number"
          min={1}
          value={days}
          onChange={(e) => setDays(Number(e.target.value) || 1)}
        />
        <Button type="submit">Save policy</Button>
      </form>
      <DataTable
        columns={[
          { id: "code", header: "Code", cell: (r) => <span className="font-mono text-xs">{String(r.code)}</span> },
          { id: "label", header: "Label", cell: (r) => String(r.label ?? "—") },
          { id: "days", header: "Retain days", cell: (r) => `${String(r.retain_days ?? "—")} d` },
          { id: "active", header: "Status", cell: (r) => <Badge tone={r.is_active ? "success" : "neutral"}>{r.is_active ? "Active" : "Inactive"}</Badge> },
        ]}
        rows={rows}
        rowKey={(r) => String(r.code ?? r.id)}
        loading={loading}
      />
    </div>
  );
}

export function PrivacyPage() {
  const { pushToast } = useUi();
  const [controls, setControls] = useState({
    marketing_consent_required: true,
    data_export_available: true,
    right_to_erasure_manual: true,
  });
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetchPrivacyControls();
      const d = res.data as {
        controls?: Record<string, boolean>;
        note?: string;
      };
      if (d.controls) {
        setControls({
          marketing_consent_required: Boolean(d.controls.marketing_consent_required),
          data_export_available: Boolean(d.controls.data_export_available),
          right_to_erasure_manual: Boolean(d.controls.right_to_erasure_manual),
        });
      }
      if (d.note) setNote(d.note);
    } catch (err) {
      pushToast({ title: "Privacy failed", description: errorMessage(err), tone: "error" });
    }
  }, [pushToast]);

  useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Settings", to: "/admin/settings" }, { label: "Privacy" }]}
        title="Privacy & consent governance"
        description="Controls persisted in settings. Customer consent records remain authoritative in CRM."
      />
      <form
        className="surface-panel space-y-3 p-4"
        onSubmit={(e) => {
          e.preventDefault();
          setSaving(true);
          void Promise.all([
            upsertSetting({ group: "privacy", key: "marketing_consent_required", value: controls.marketing_consent_required }),
            upsertSetting({ group: "privacy", key: "data_export_available", value: controls.data_export_available }),
            upsertSetting({ group: "privacy", key: "right_to_erasure_manual", value: controls.right_to_erasure_manual }),
          ])
            .then(() => {
              pushToast({ title: "Privacy settings saved", tone: "success" });
              return load();
            })
            .catch((err) =>
              pushToast({ title: "Save failed", description: errorMessage(err), tone: "error" }),
            )
            .finally(() => setSaving(false));
        }}
      >
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={controls.marketing_consent_required}
            onChange={(e) =>
              setControls({ ...controls, marketing_consent_required: e.target.checked })
            }
          />
          Require explicit customer marketing consent before promotional outreach
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={controls.data_export_available}
            onChange={(e) =>
              setControls({ ...controls, data_export_available: e.target.checked })
            }
          />
          Enable customer personal data export workflow
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={controls.right_to_erasure_manual}
            onChange={(e) =>
              setControls({ ...controls, right_to_erasure_manual: e.target.checked })
            }
          />
          Require manual staff approval before customer account erasure
        </label>
        {note ? <p className="text-xs text-muted">{note}</p> : null}
        <Button type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save privacy controls"}
        </Button>
      </form>
    </div>
  );
}

export function FeatureFlagsPage() {
  const { pushToast } = useUi();
  const [rows, setRows] = useState<Array<{ id: number; key: string; enabled: boolean; description?: string }>>(
    [],
  );

  const load = useCallback(() => {
    void listFeatureFlags()
      .then((res) => setRows(unwrapList(res.data)))
      .catch((err) =>
        pushToast({ title: "Flags failed", description: errorMessage(err), tone: "error" }),
      );
  }, [pushToast]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Settings", to: "/admin/settings" }, { label: "Flags" }]}
        title="Feature flags"
        description="Toggle platform capabilities safely. Changes create revision history for rollback."
      />
      <div className="space-y-2">
        {rows.map((f) => (
          <div key={f.id} className="surface-panel flex items-center justify-between gap-2 p-3 text-sm">
            <div>
              <div className="font-mono font-semibold">{f.key}</div>
              <div className="text-xs text-muted">{f.description ?? "Platform feature flag"}</div>
            </div>
            <div className="flex items-center gap-2">
              <Badge tone={f.enabled ? "success" : "neutral"}>{f.enabled ? "Enabled" : "Disabled"}</Badge>
              <Button
                variant={f.enabled ? "secondary" : "primary"}
                className="!px-2.5 !py-1 text-xs"
                onClick={() => {
                  void updateFeatureFlag(f.id, { enabled: !f.enabled })
                    .then(() => {
                      pushToast({ title: `${f.key} ${!f.enabled ? "enabled" : "disabled"}`, tone: "success" });
                      load();
                    })
                    .catch((err) =>
                      pushToast({ title: "Update failed", description: errorMessage(err), tone: "error" }),
                    );
                }}
              >
                {f.enabled ? "Disable" : "Enable"}
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SystemHealthPage() {
  const { pushToast } = useUi();
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    void fetchSystemHealth()
      .then((res) => setData(res.data))
      .catch((err) =>
        pushToast({ title: "Health failed", description: errorMessage(err), tone: "error" }),
      )
      .finally(() => setLoading(false));
  }, [pushToast]);

  useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Settings", to: "/admin/settings" }, { label: "Health" }]}
        title="Operational system health"
        description="Live database, cache, storage, queue, and messaging channel readiness probes."
        actions={<Button variant="secondary" onClick={load}>Run probe</Button>}
      />
      {loading || !data ? (
        <div className="surface-panel p-6">
          <Spinner label="Probing system health…" />
        </div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard label="Application" value={String(data.app ?? "ok").toUpperCase()} />
            <KpiCard label="Database" value={String(data.database ?? "unknown").toUpperCase()} />
            <KpiCard label="Cache store" value={String(data.cache ?? "unknown").toUpperCase()} />
            <KpiCard
              label="Public storage"
              value={data.storage_writable ? "Writable" : "Not writable"}
            />
            <KpiCard
              label="Queue driver"
              value={String(data.queue ?? "sync")}
              hint={`${formatCount(Number(data.pending_jobs ?? 0))} pending · ${formatCount(Number(data.failed_jobs ?? 0))} failed`}
            />
            <KpiCard
              label="Mail transport"
              value={data.mail_configured ? "Configured" : `Fallback (${String(data.mail_mailer ?? "log")})`}
            />
            <KpiCard
              label="Failed webhooks"
              value={formatCount(Number(data.failed_webhook_deliveries ?? 0))}
            />
            <KpiCard
              label="Currency / TZ"
              value={`${String(data.currency ?? "BDT")} · ${String(data.timezone ?? "UTC")}`}
              hint={data.checked_at ? `Checked ${new Date(String(data.checked_at)).toLocaleTimeString()}` : undefined}
            />
          </div>
        </>
      )}
    </div>
  );
}

export function ConfigHistoryPage() {
  const { hasPermission } = useAuth();
  const canManage = hasPermission("settings.manage");
  const { pushToast } = useUi();
  const [rows, setRows] = useState<Array<Record<string, unknown>>>([]);
  const [meta, setMeta] = useState<ServerMeta | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [rollbackId, setRollbackId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listConfigRevisions({ page: String(page) });
      const p = unwrapPaginator<Record<string, unknown>>(res);
      setRows(p.rows);
      setMeta(p.meta);
    } catch (err) {
      pushToast({ title: "History failed", description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [page, pushToast]);

  useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  const columns: Column<Record<string, unknown>>[] = [
    { id: "id", header: "Rev", cell: (r) => `#${String(r.id)}` },
    { id: "scope", header: "Scope", cell: (r) => <Badge tone="neutral">{String(r.scope ?? "—")}</Badge> },
    { id: "key", header: "Subject", cell: (r) => <span className="font-mono text-xs">{String(r.subject_key ?? "—")}</span> },
    { id: "before", header: "Before", cell: (r) => <span className="text-xs text-muted">{JSON.stringify(r.before)}</span> },
    { id: "after", header: "After", cell: (r) => <span className="text-xs">{JSON.stringify(r.after)}</span> },
    {
      id: "action",
      header: "Action",
      cell: (r) =>
        canManage && !r.rolled_back_at && r.before ? (
          <Button
            variant="secondary"
            className="!px-2 !py-1 text-xs"
            onClick={() => setRollbackId(Number(r.id))}
          >
            Rollback
          </Button>
        ) : (
          <span className="text-xs text-muted">{r.rolled_back_at ? "Rolled back" : "—"}</span>
        ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Settings", to: "/admin/settings" }, { label: "History" }]}
        title="Configuration revision history"
        description="Every settings and feature-flag mutation is snapshotted for deterministic rollback."
      />
      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(r) => String(r.id)}
        loading={loading}
        server={
          meta
            ? {
                page: meta.current_page,
                pageCount: meta.last_page,
                total: meta.total,
                pageSize: meta.per_page,
                onPageChange: setPage,
              }
            : undefined
        }
      />
      <ConfirmDialog
        open={rollbackId != null}
        title={`Rollback revision #${rollbackId}?`}
        message="Restores the previous snapshot and logs an audit event."
        confirmLabel="Rollback"
        danger
        onCancel={() => setRollbackId(null)}
        onConfirm={() => {
          if (rollbackId == null) return;
          const id = rollbackId;
          setRollbackId(null);
          void rollbackRevision(id)
            .then(() => {
              pushToast({ title: "Rolled back", tone: "success" });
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
