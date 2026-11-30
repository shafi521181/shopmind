import { env } from "@/config/env";

export function AdminFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="mt-auto border-t border-[var(--color-border)] px-4 py-3 text-center text-[11px] text-muted md:px-6 md:text-left">
      <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <p>© {year} ShopMind AI — Operations console</p>
        <p>
          {env.isDevelopment ? "Local development" : "Production"} · Nav visibility ≠ authorization
        </p>
      </div>
    </footer>
  );
}
