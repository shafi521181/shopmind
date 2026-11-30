import { AdminFooter } from "@/components/shell/AdminFooter";
import { CommandPalette } from "@/components/shell/CommandPalette";
import { Sidebar } from "@/components/shell/Sidebar";
import { TopNav } from "@/components/shell/TopNav";
import type { NotificationItem } from "@/components/shell/NotificationsPanel";
import { ToastViewport } from "@/components/ui/ToastViewport";
import { useUi } from "@/context/UiContext";

export function AdminShell({
  children,
  notifications = [],
}: {
  children: React.ReactNode;
  notifications?: NotificationItem[];
}) {
  const { density, toasts, dismissToast } = useUi();

  return (
    <div
      className="flex min-h-screen bg-[var(--color-canvas)]"
      data-density={density}
      data-env={import.meta.env.DEV ? "development" : "production"}
    >
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopNav notifications={notifications} />
        <main className="mx-auto w-full max-w-[var(--content-max)] flex-1 px-3 py-4 md:px-6 md:py-6">
          {children}
        </main>
        <AdminFooter />
      </div>
      <CommandPalette />
      <ToastViewport toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
