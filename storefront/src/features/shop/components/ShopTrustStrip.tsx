import { Package, ShieldCheck, Truck, Undo2 } from "@/components/icons";

const POINTS = [
  {
    title: "Honest listings",
    description: "Availability and delivery appear only when the catalog or checkout confirms them.",
    Icon: ShieldCheck,
  },
  {
    title: "Checkout-confirmed shipping",
    description: "Fees and windows are never invented on listing pages.",
    Icon: Truck,
  },
  {
    title: "Secure payments",
    description: "Payment methods show only when live checkout rules are connected.",
    Icon: Package,
  },
  {
    title: "Clear returns policy",
    description: "Return terms come from published policy pages — not marketing copy.",
    Icon: Undo2,
  },
] as const;

export function ShopTrustStrip() {
  return (
    <section className="w-full py-8 md:py-10" aria-label="Shopping reassurances">
      <div className="container-shop">
        <ul className="grid grid-cols-1 gap-4 rounded-2xl bg-surface-low p-5 shadow-[var(--shadow-soft)] md:grid-cols-2 md:p-6 lg:grid-cols-4">
          {POINTS.map(({ title, description, Icon }) => (
            <li key={title} className="flex items-start gap-3">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-fixed text-primary">
                <Icon className="h-5 w-5" strokeWidth={1.6} aria-hidden />
              </span>
              <div>
                <p className="text-[length:var(--text-label-lg)] font-bold text-charcoal">{title}</p>
                <p className="mt-0.5 text-[length:var(--text-body-md)] text-muted">{description}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
