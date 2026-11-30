import type { HomepageTrustPoint } from "@/types/homepage";
import {
  CheckCircle2,
  ShieldCheck,
  Truck,
  Undo2,
  type LucideIcon,
} from "@/components/icons";

const ICONS: Record<NonNullable<HomepageTrustPoint["icon"]>, LucideIcon> = {
  bolt: Truck,
  shield: ShieldCheck,
  verified: CheckCircle2,
  return: Undo2,
};

export function HomeTrust({ points }: { points: HomepageTrustPoint[] }) {
  return (
    <section className="w-full bg-surface py-12 md:py-16" aria-labelledby="home-trust-heading">
      <div className="container-shop">
        <div className="mx-auto mb-10 max-w-xl text-center">
          <span className="text-[length:var(--text-label-sm)] font-semibold uppercase tracking-[0.14em] text-primary">
            The ShopMind promise
          </span>
          <h2
            id="home-trust-heading"
            className="typo-editorial mt-2 text-[length:var(--text-headline-xl)] tracking-[-0.02em] text-charcoal"
          >
            A Better Way to Shop Luxury
          </h2>
          <p className="mt-3 text-[length:var(--text-body-md)] text-muted">
            Honest merchandising from browse to checkout — AI assists, never invents commerce facts.
          </p>
        </div>
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4 lg:gap-5">
          {points.map((point) => {
            const Icon = point.icon ? ICONS[point.icon] : CheckCircle2;
            return (
              <li
                key={point.id}
                className="flex flex-col gap-4 rounded-2xl border border-border/60 bg-surface-low/80 p-6 transition hover:border-border hover:bg-white"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-primary shadow-[var(--shadow-soft)] ring-1 ring-border/50">
                  <Icon className="h-5 w-5" strokeWidth={1.6} aria-hidden />
                </div>
                <div>
                  <h3 className="mb-1.5 text-[length:var(--text-label-lg)] font-semibold tracking-[-0.01em] text-charcoal">
                    {point.title}
                  </h3>
                  <p className="text-[length:var(--text-body-md)] leading-relaxed text-muted">
                    {point.description}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
