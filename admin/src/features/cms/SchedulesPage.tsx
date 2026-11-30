import { useEffect, useState } from "react";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/context/AuthContext";
import { useUi } from "@/context/UiContext";
import { unwrapList } from "@/lib/api-list";
import { errorMessage } from "@/lib/errors";
import { cancelSchedule, listSchedules, processDueSchedules } from "@/services/cms";

type ScheduleRow = {
  id: number;
  schedulable_type: string;
  schedulable_id: number;
  action: string;
  scheduled_for?: string;
  status: string;
  failure_reason?: string | null;
};

export function SchedulesPage() {
  const { pushToast } = useUi();
  const { hasPermission } = useAuth();
  const canPublish = hasPermission("cms.publish");
  const [rows, setRows] = useState<ScheduleRow[]>([]);

  async function load() {
    try {
      const res = await listSchedules();
      setRows(unwrapList<ScheduleRow>(res.data));
    } catch (err) {
      pushToast({ title: "Schedules load failed", description: errorMessage(err), tone: "error" });
    }
  }

  useEffect(() => {
    void Promise.resolve().then(() => load());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Content", to: "/content/cms" }, { label: "Schedules" }]}
        title="Publication schedules"
        description="Pending and processed CMS publish jobs. Runtime: php artisan schedule:run every minute."
        actions={
          canPublish ? (
            <Button
              variant="secondary"
              onClick={() =>
                void processDueSchedules()
                  .then((res) => {
                    pushToast({
                      title: `Processed ${res.data.processed ?? 0} due schedule(s)`,
                      tone: "success",
                    });
                    return load();
                  })
                  .catch((err) =>
                    pushToast({ title: "Run failed", description: errorMessage(err), tone: "error" }),
                  )
              }
            >
              Process due now
            </Button>
          ) : null
        }
      />
      <div className="surface-panel divide-y divide-[var(--color-border)]">
        {rows.length === 0 ? (
          <p className="p-4 text-sm text-[var(--color-ink-muted)]">No schedules.</p>
        ) : (
          rows.map((r) => (
            <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
              <div>
                <div className="font-medium">
                  {r.action} · {r.schedulable_type} #{r.schedulable_id}
                </div>
                <div className="text-[var(--color-ink-muted)]">{r.scheduled_for}</div>
                {r.failure_reason ? <div className="text-[var(--color-danger)]">{r.failure_reason}</div> : null}
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={r.status} />
                {canPublish && r.status === "pending" ? (
                  <Button
                    variant="ghost"
                    className="text-xs"
                    onClick={() =>
                      void cancelSchedule(r.id)
                        .then(() => {
                          pushToast({ title: "Schedule cancelled", tone: "info" });
                          return load();
                        })
                        .catch((err) =>
                          pushToast({ title: "Cancel failed", description: errorMessage(err), tone: "error" }),
                        )
                    }
                  >
                    Cancel
                  </Button>
                ) : null}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
