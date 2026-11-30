import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/Badge";
import { Drawer } from "@/components/ui/Drawer";

export type NotificationItem = {
  id: string;
  title: string;
  body: string;
  href?: string;
  tone?: "violet" | "warn" | "success" | "danger";
};

export function NotificationsPanel({
  open,
  onClose,
  items,
}: {
  open: boolean;
  onClose: () => void;
  items: NotificationItem[];
}) {
  return (
    <Drawer open={open} onClose={onClose} title="Notifications">
      {items.length === 0 ? (
        <p className="text-sm text-muted">No unread operational notices.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((item) => (
            <li
              key={item.id}
              className="rounded-[var(--radius-md)] border border-[var(--color-border)] p-3"
            >
              <div className="mb-1 flex items-center gap-2">
                <Badge tone={item.tone ?? "violet"}>{item.tone ?? "info"}</Badge>
                <p className="text-sm font-semibold">{item.title}</p>
              </div>
              <p className="text-xs text-muted">{item.body}</p>
              {item.href ? (
                <Link
                  to={item.href}
                  onClick={onClose}
                  className="mt-2 inline-block text-xs font-semibold text-[var(--color-primary)] hover:underline"
                >
                  Open queue →
                </Link>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </Drawer>
  );
}
