import Image from "next/image";
import type { HomepageTestimonial } from "@/types/homepage";

export function HomeTestimonials({ testimonials }: { testimonials: HomepageTestimonial[] }) {
  if (testimonials.length === 0) return null;

  return (
    <section className="w-full bg-surface-low py-10 md:py-16" aria-labelledby="home-testimonials-heading">
      <div className="container-shop">
        <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <span className="text-[length:var(--text-label-sm)] font-bold uppercase tracking-widest text-primary">
              Client reflections
            </span>
            <h2
              id="home-testimonials-heading"
              className="typo-editorial mt-1 text-[length:var(--text-headline-xl)] text-charcoal"
            >
              Loved by Our Discerning Patrons
            </h2>
          </div>
          <p className="max-w-md text-[length:var(--text-label-md)] text-muted">
            Illustrative quotes for layout — not verified aggregate ratings.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {testimonials.map((item) => (
            <article
              key={item.id}
              className="flex flex-col justify-between rounded-2xl bg-white p-6 shadow-[var(--shadow-soft)]"
            >
              <p className="mb-6 text-[length:var(--text-body-md)] italic text-charcoal">
                “{item.quote}”
              </p>
              <div className="flex items-center justify-between border-t border-surface-container pt-4">
                <div>
                  <h4 className="text-[length:var(--text-label-lg)] font-bold text-charcoal">
                    {item.name}
                  </h4>
                  <span className="text-[length:var(--text-label-sm)] text-outline">
                    {item.location}
                  </span>
                </div>
                {item.imageUrl ? (
                  <div className="relative h-10 w-10 flex-shrink-0 overflow-hidden rounded-lg bg-surface-container">
                    <Image
                      src={item.imageUrl}
                      alt={item.imageAlt ?? ""}
                      fill
                      sizes="40px"
                      className="object-cover"
                    />
                  </div>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
