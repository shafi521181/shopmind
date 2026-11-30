import { useCallback, useEffect, useState } from "react";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { Spinner } from "@/components/ui/Spinner";
import { useAuth } from "@/context/AuthContext";
import { useUi } from "@/context/UiContext";
import { errorMessage } from "@/lib/errors";
import {
  getOrderFraudRisk,
  reassessOrderFraudRisk,
  updateOrderFraudReview,
  type FraudRiskAssessment,
} from "@/services/orders";

export function OrderRiskPanel({ orderNumber }: { orderNumber: string }) {
  const { pushToast } = useUi();
  const { hasPermission } = useAuth();
  const canManage = hasPermission("orders.manage");

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [assessment, setAssessment] = useState<FraudRiskAssessment | null>(null);
  const [reviewStatus, setReviewStatus] = useState("none");
  const [reviewNote, setReviewNote] = useState("");

  const load = useCallback(async () => {
    if (!orderNumber || !canManage) return;
    setLoading(true);
    try {
      const res = await getOrderFraudRisk(orderNumber);
      setAssessment(res.data.assessment);
      setReviewStatus(res.data.assessment.review_status ?? "none");
      setReviewNote(res.data.assessment.review_note ?? "");
    } catch (err) {
      pushToast({ title: "Risk panel failed", description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [canManage, orderNumber, pushToast]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!canManage) {
    return null;
  }

  async function onReassess() {
    setBusy(true);
    try {
      const res = await reassessOrderFraudRisk(orderNumber);
      setAssessment(res.data.assessment);
      pushToast({
        title: "Risk reassessed",
        description: "Advisory only — payment/inventory unchanged.",
        tone: "success",
      });
    } catch (err) {
      pushToast({ title: "Reassess failed", description: errorMessage(err), tone: "error" });
    } finally {
      setBusy(false);
    }
  }

  async function onSaveReview() {
    setBusy(true);
    try {
      const res = await updateOrderFraudReview(orderNumber, {
        review_status: reviewStatus,
        review_note: reviewNote || undefined,
      });
      setAssessment(res.data.assessment);
      pushToast({
        title: "Review status saved",
        description: "Manual triage only — no automatic reject/blacklist.",
        tone: "success",
      });
    } catch (err) {
      pushToast({ title: "Review update failed", description: errorMessage(err), tone: "error" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="surface-panel space-y-3 p-4" data-testid="order-risk-panel">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Order fraud risk</h2>
        <Button variant="secondary" className="!px-2 !py-1 text-xs" disabled={busy || loading} onClick={() => void onReassess()}>
          Reassess
        </Button>
      </div>

      {loading ? (
        <Spinner label="Loading risk assessment…" />
      ) : !assessment?.available ? (
        <p className="text-sm text-muted">{assessment?.message ?? "No assessment yet."}</p>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="font-semibold">Score {assessment.score}/100</span>
            <StatusBadge status={assessment.band ?? "unknown"} />
            <StatusBadge status={assessment.review_status ?? "none"} />
            <span className="text-xs text-muted">Ruleset {assessment.ruleset_version}</span>
          </div>
          <p className="text-xs text-muted">
            {assessment.false_positive_note} Accuracy {assessment.accuracy_status}. Auto-action:{" "}
            {assessment.auto_action}.
          </p>
          <ul className="space-y-1 text-sm">
            {(assessment.reasons ?? []).length === 0 ? (
              <li className="text-muted">No elevated risk signals fired.</li>
            ) : (
              (assessment.reasons ?? []).map((reason) => (
                <li key={reason.code} className="rounded bg-[var(--color-canvas)] px-2 py-1">
                  <span className="font-mono text-xs">{reason.code}</span>
                  <span className="mx-2 text-xs text-muted">+{reason.points}</span>
                  <span>{reason.detail}</span>
                </li>
              ))
            )}
          </ul>
          <div className="grid gap-2 sm:grid-cols-[180px_1fr_auto] sm:items-end">
            <Select
              label="Manual review"
              value={reviewStatus}
              onChange={(e) => setReviewStatus(e.target.value)}
            >
              <option value="none">None</option>
              <option value="open">Open</option>
              <option value="cleared">Cleared</option>
              <option value="confirmed_risk">Confirmed risk</option>
            </Select>
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium">Review note</span>
              <input
                className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white px-3 py-2"
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                maxLength={500}
                placeholder="Staff triage notes (optional)"
              />
            </label>
            <Button disabled={busy} onClick={() => void onSaveReview()}>
              Save review
            </Button>
          </div>
        </>
      )}
    </section>
  );
}
