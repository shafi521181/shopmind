import { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import { RequirePermission } from "@/components/auth/RequirePermission";
import { CommerceSubnav } from "@/components/commerce/CommerceSubnav";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { useUi } from "@/context/UiContext";
import { errorMessage } from "@/lib/errors";
import {
  fetchPosHardwareReadiness,
  simulatePosCashDrawer,
  type PosHardwareReadiness,
} from "@/services/pos";

const items = [
  { to: "/commerce/pos", label: "Registers", end: true },
  { to: "/commerce/pos/checkout", label: "Cashier" },
  { to: "/commerce/pos/shifts", label: "Shifts" },
  { to: "/commerce/pos/sales", label: "Sales / payments" },
  { to: "/commerce/pos/returns", label: "Returns" },
  { to: "/commerce/pos/close", label: "Closing" },
];

export function PosLayout() {
  const { pushToast } = useUi();
  const [hw, setHw] = useState<PosHardwareReadiness | null>(null);

  useEffect(() => {
    void fetchPosHardwareReadiness()
      .then((res) => setHw(res.data))
      .catch(() => setHw(null));
  }, []);

  return (
    <RequirePermission anyOf={["pos.operate", "pos.manage"]}>
      <div className="space-y-4">
        <CommerceSubnav items={items} />
        {hw ? (
          <div className="surface-panel space-y-2 p-3 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold">POS hardware readiness</span>
              <Badge tone="warn">PHYSICAL_VERIFIED never auto-claimed</Badge>
              <Badge>{hw.accuracy_status}</Badge>
              <Badge tone="neutral">Devices: {hw.device_models ?? "UNKNOWN"}</Badge>
            </div>
            <ul className="flex flex-wrap gap-2">
              {hw.capabilities.map((c) => (
                <li key={c.code}>
                  <Badge
                    tone={
                      c.status === "SOFTWARE_VERIFIED" || c.status === "SIMULATED_VERIFIED"
                        ? "success"
                        : c.status === "BLOCKED"
                          ? "danger"
                          : "warn"
                    }
                  >
                    {c.label}: {c.status}
                  </Badge>
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                onClick={() => {
                  void simulatePosCashDrawer()
                    .then((res) => {
                      pushToast({
                        title: "Cash drawer simulation",
                        description: res.data.note,
                        tone: "warn",
                      });
                    })
                    .catch((err) =>
                      pushToast({
                        title: "Drawer simulate failed",
                        description: errorMessage(err),
                        tone: "error",
                      }),
                    );
                }}
              >
                Simulate cash drawer (not physical)
              </Button>
            </div>
            <p className="text-xs text-muted">{hw.secrets_note}</p>
          </div>
        ) : null}
        <Outlet />
      </div>
    </RequirePermission>
  );
}
