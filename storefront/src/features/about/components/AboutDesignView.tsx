import Image from "next/image";
import Link from "next/link";
import { aboutDesignFixture as data } from "@/data/fixtures/about-design";

function Ms({ name, className = "" }: { name: string; className?: string }) {
  return (
    <span className={`material-symbols-outlined ${className}`} aria-hidden data-ms={name} />
  );
}

export function AboutDesignView() {
  return (
    <main className="min-h-[calc(100vh-20rem)] w-full overflow-x-clip bg-surface">
      <div className="flex w-full min-w-0 flex-col">
        {/* Breadcrumb & anchors */}
        <section className="w-full bg-surface-container-low px-margin-sm py-space-sm lg:px-margin">
          <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-space-sm font-label-md text-label-md text-on-surface-variant md:flex-row md:items-center">
            <nav aria-label="Breadcrumb" className="flex items-center gap-space-xs tracking-wider">
              {data.breadcrumb.map((crumb, i) => (
                <span key={crumb.label} className="contents">
                  {i > 0 ? <span className="text-outline-variant">/</span> : null}
                  {crumb.href ? (
                    <Link href={crumb.href} className="transition-colors hover:text-on-surface">
                      {crumb.label}
                    </Link>
                  ) : crumb.current ? (
                    <span className="font-semibold text-primary text-on-surface">{crumb.label}</span>
                  ) : (
                    <span className="transition-colors hover:text-on-surface">{crumb.label}</span>
                  )}
                </span>
              ))}
            </nav>
            <div className="hidden items-center gap-space-md font-label-sm text-label-sm tracking-widest text-on-surface-variant uppercase lg:flex">
              {data.anchors.map((a, i) => (
                <span key={a.href} className="contents">
                  {i > 0 ? <span className="font-light text-outline-variant">•</span> : null}
                  <a href={a.href} className="py-1 transition-colors hover:text-primary">
                    {a.label}
                  </a>
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Hero */}
        <section className="relative w-full overflow-hidden px-margin-sm pt-space-xl pb-space-xl lg:px-margin">
          <div className="mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-gutter lg:grid-cols-12">
            <div className="flex flex-col justify-center space-y-space-lg pr-0 lg:col-span-7 lg:pr-space-xl">
              <div className="inline-flex items-center gap-space-xs font-label-sm text-label-sm font-semibold tracking-widest text-primary-container uppercase">
                <Ms name={data.hero.eyebrowIcon} className="text-[16px]" />
                <span>{data.hero.eyebrow}</span>
              </div>
              <h1 className="font-headline-2xl text-headline-2xl leading-[1.05] tracking-tight text-on-surface">
                {data.hero.titleLead} <br />
                <span className="font-normal italic">{data.hero.titleItalic}</span>
              </h1>
              <p className="max-w-xl font-body-xl text-body-xl leading-relaxed text-on-surface-variant">
                {data.hero.body}
              </p>
              <div className="flex flex-wrap items-center gap-space-md pt-space-sm">
                <Link
                  href={data.hero.primaryHref}
                  className="flex items-center gap-space-xs rounded-full bg-on-surface px-8 py-3.5 font-label-lg text-label-lg font-semibold text-surface shadow-sm transition-all hover:bg-tertiary"
                >
                  <span>{data.hero.primaryCta}</span>
                  <Ms name="arrow_forward" className="text-[18px]" />
                </Link>
                <a
                  href={data.hero.secondaryHref}
                  className="flex items-center gap-space-xs rounded-full bg-surface-container-lowest px-8 py-3.5 font-label-lg text-label-lg font-semibold text-on-surface shadow-sm transition-colors hover:bg-surface-container"
                >
                  <span>{data.hero.secondaryCta}</span>
                  <Ms name="south" className="text-[18px]" />
                </a>
              </div>
              <div className="grid max-w-lg grid-cols-3 gap-2 pt-space-md sm:gap-space-md">
                {data.hero.stats.map((s) => (
                  <div key={s.label} className="flex min-w-0 flex-col">
                    <span
                      className={`font-price-display text-[length:var(--text-headline-md)] sm:text-price-display ${
                        s.tone === "primary" ? "text-primary-container" : "text-on-surface"
                      }`}
                    >
                      {s.value}
                    </span>
                    <span className="font-label-sm text-label-sm tracking-wider text-on-surface-variant uppercase break-words">
                      {s.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <div className="relative mt-space-lg lg:col-span-5 lg:mt-0">
              <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl bg-surface-container shadow-xl">
                <Image
                  src={data.hero.imageUrl}
                  alt={data.hero.imageAlt}
                  fill
                  priority
                  className="object-cover"
                  sizes="(max-width: 1024px) 100vw, 40vw"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-on-surface/40 via-transparent to-transparent" />
                <div className="absolute right-6 bottom-6 left-6 rounded-lg bg-surface-container-lowest/95 p-space-md shadow-sm backdrop-blur-md">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="block font-label-sm text-label-sm font-semibold tracking-widest text-primary-container uppercase">
                        {data.hero.overlayEyebrow}
                      </span>
                      <span className="font-headline-sm text-headline-sm text-on-surface">
                        {data.hero.overlayTitle}
                      </span>
                    </div>
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-container text-on-surface">
                      <Ms name={data.hero.overlayIcon} className="text-[18px]" />
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Credo */}
        <section className="w-full bg-surface-container-lowest px-margin-sm py-space-xl lg:px-margin">
          <div className="mx-auto max-w-4xl space-y-space-md text-center">
            <span className="block font-label-sm text-label-sm font-bold tracking-[0.2em] text-primary-container uppercase">
              {data.credo.eyebrow}
            </span>
            <h2 className="font-headline-xl text-headline-xl font-medium leading-snug text-on-surface italic">
              {data.credo.quote}
            </h2>
            <div className="flex items-center justify-center gap-space-sm pt-space-xs font-label-md text-label-md text-on-surface-variant">
              {data.credo.meta.map((item, i) => (
                <span key={item} className="contents">
                  {i > 0 ? <span className="text-outline-variant">•</span> : null}
                  <span>{item}</span>
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Our Story */}
        <section className="w-full px-margin-sm py-space-xl lg:px-margin" id="our-story">
          <div className="mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-gutter lg:grid-cols-12">
            <div className="relative order-2 lg:order-1 lg:col-span-6">
              <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-surface-container shadow-md">
                <Image
                  src={data.story.imageUrl}
                  alt={data.story.imageAlt}
                  fill
                  className="object-cover"
                  sizes="(max-width: 1024px) 100vw, 50vw"
                />
              </div>
              <div className="absolute -right-4 -bottom-6 hidden w-48 rounded-lg bg-surface-container-lowest p-4 shadow-xl sm:block">
                <span className="mb-1 block font-label-sm text-label-sm tracking-widest text-on-surface-variant uppercase">
                  {data.story.badgeEyebrow}
                </span>
                <span className="font-headline-sm text-headline-sm font-semibold text-on-surface">
                  {data.story.badgeTitle}
                </span>
                <span className="mt-1 block font-label-sm text-label-sm text-on-surface-variant">
                  {data.story.badgeBody}
                </span>
              </div>
            </div>
            <div className="order-1 flex flex-col space-y-space-md pl-0 lg:order-2 lg:col-span-6 lg:pl-space-lg">
              <span className="font-label-sm text-label-sm font-bold tracking-widest text-primary-container uppercase">
                {data.story.eyebrow}
              </span>
              <h2 className="font-headline-xl text-headline-xl tracking-tight text-on-surface">
                {data.story.title}
              </h2>
              <div className="space-y-space-sm font-body-lg text-body-lg leading-relaxed text-on-surface-variant">
                {data.story.paragraphs.map((p) => (
                  <p key={p.slice(0, 40)}>{p}</p>
                ))}
                <p className="font-medium text-on-surface">{data.story.closing}</p>
              </div>
            </div>
          </div>
        </section>

        {/* Purpose */}
        <section
          className="w-full bg-surface-container-low px-margin-sm py-space-xl lg:px-margin"
          id="purpose"
        >
          <div className="mx-auto max-w-[1440px] space-y-space-lg">
            <div className="max-w-2xl">
              <span className="font-label-sm text-label-sm font-bold tracking-widest text-primary uppercase">
                {data.purpose.eyebrow}
              </span>
              <h2 className="mt-1 font-headline-lg text-headline-lg text-on-surface">
                {data.purpose.title}
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-space-lg md:grid-cols-2">
              {data.purpose.cards.map((card) => (
                <div
                  key={card.eyebrow}
                  className="flex flex-col justify-between space-y-space-md rounded-xl bg-surface-container-lowest p-space-xl shadow-sm"
                >
                  <div className="space-y-space-sm">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-full ${
                        card.iconTone === "secondary"
                          ? "bg-secondary-fixed text-secondary"
                          : "bg-primary-fixed text-primary"
                      }`}
                    >
                      <Ms name={card.icon} className="text-[22px]" />
                    </div>
                    <span className="font-label-sm text-label-sm font-semibold tracking-widest text-on-surface-variant uppercase">
                      {card.eyebrow}
                    </span>
                    <h3 className="font-headline-md text-headline-md text-on-surface">{card.title}</h3>
                    <p className="font-body-lg text-body-lg leading-relaxed text-on-surface-variant">
                      {card.body}
                    </p>
                  </div>
                  <div
                    className={`flex items-center gap-1 pt-space-sm font-label-sm text-label-sm font-semibold ${
                      card.footTone === "secondary" ? "text-secondary" : "text-primary-container"
                    }`}
                  >
                    <span>{card.foot}</span>
                    <Ms name="arrow_right_alt" className="text-[16px]" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Values */}
        <section className="w-full px-margin-sm py-space-xl lg:px-margin">
          <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-gutter lg:grid-cols-12">
            <div className="space-y-space-md lg:col-span-4">
              <span className="font-label-sm text-label-sm font-bold tracking-widest text-primary-container uppercase">
                {data.values.eyebrow}
              </span>
              <h2 className="font-headline-xl text-headline-xl text-on-surface">{data.values.title}</h2>
              <p className="font-body-lg text-body-lg leading-relaxed text-on-surface-variant">
                {data.values.blurb}
              </p>
              <div className="space-y-space-xs rounded-lg bg-surface-container p-space-md">
                <span className="block font-label-sm text-label-sm font-semibold text-on-surface uppercase">
                  {data.values.guaranteeTitle}
                </span>
                <p className="font-body-md text-body-md text-on-surface-variant">
                  {data.values.guaranteeBody}
                </p>
              </div>
            </div>
            <div className="flex flex-col space-y-space-sm lg:col-span-8">
              {data.values.items.map((item) => (
                <div
                  key={item.n}
                  className="grid grid-cols-1 items-baseline gap-space-md rounded-xl bg-surface-container-lowest p-space-lg shadow-sm transition-shadow hover:shadow-md md:grid-cols-12"
                >
                  <span className="font-headline-md text-headline-md font-light text-primary-container md:col-span-2">
                    {item.n}
                  </span>
                  <div className="md:col-span-3">
                    <h3 className="font-headline-sm text-headline-sm text-on-surface">{item.title}</h3>
                    <span className="font-label-sm text-label-sm tracking-wider text-on-surface-variant uppercase">
                      {item.subtitle}
                    </span>
                  </div>
                  <p className="font-body-md text-body-md leading-relaxed text-on-surface-variant md:col-span-7">
                    {item.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Difference pillars */}
        <section
          className="w-full bg-surface-container-low px-margin-sm py-space-xl lg:px-margin"
          id="difference"
        >
          <div className="mx-auto max-w-[1440px] space-y-space-xl">
            <div className="flex flex-col justify-between gap-space-md md:flex-row md:items-end">
              <div className="max-w-2xl space-y-space-xs">
                <span className="font-label-sm text-label-sm font-bold tracking-widest text-primary-container uppercase">
                  {data.difference.eyebrow}
                </span>
                <h2 className="font-headline-xl text-headline-xl text-on-surface">
                  {data.difference.title}
                </h2>
              </div>
              <p className="max-w-sm font-body-md text-body-md text-on-surface-variant">
                {data.difference.blurb}
              </p>
            </div>
            <div className="grid grid-cols-1 gap-gutter md:grid-cols-3 lg:grid-cols-5">
              {data.difference.pillars.map((p) => (
                <div
                  key={p.title}
                  className="flex flex-col justify-between space-y-space-md rounded-xl bg-surface-container-lowest p-space-md shadow-sm transition-transform hover:-translate-y-1"
                >
                  <div className="space-y-space-sm">
                    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-surface-container text-primary-container">
                      <Ms name={p.icon} className="text-[24px]" />
                    </div>
                    <h3 className="font-headline-sm text-headline-sm text-on-surface">{p.title}</h3>
                    <p className="font-body-md text-body-md text-on-surface-variant">{p.body}</p>
                  </div>
                  <div className="rounded bg-surface-container-low p-2.5 font-label-sm text-label-sm text-on-surface-variant">
                    {p.chip}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Responsible AI */}
        <section className="w-full px-margin-sm py-space-xl lg:px-margin" id="responsible-ai">
          <div className="mx-auto max-w-[1440px] space-y-space-xl">
            <div className="max-w-3xl space-y-space-xs">
              <span className="font-label-sm text-label-sm font-bold tracking-widest text-primary-container uppercase">
                {data.ai.eyebrow}
              </span>
              <h2 className="font-headline-2xl text-headline-2xl text-on-surface">{data.ai.title}</h2>
              <p className="font-body-lg text-body-lg text-on-surface-variant">{data.ai.body}</p>
            </div>
            <div className="grid grid-cols-1 items-start gap-gutter lg:grid-cols-12">
              <div className="space-y-space-md rounded-xl bg-surface-container-lowest p-space-lg shadow-md lg:col-span-6">
                <div className="flex items-center justify-between pb-space-sm">
                  <div className="flex items-center gap-space-xs">
                    <span className="inline-block h-3 w-3 rounded-full bg-error/70" />
                    <span className="inline-block h-3 w-3 rounded-full bg-secondary-container/70" />
                    <span className="inline-block h-3 w-3 rounded-full bg-primary/70" />
                    <span className="ml-2 font-label-sm text-label-sm font-medium text-on-surface-variant">
                      {data.ai.studioLabel}
                    </span>
                  </div>
                  <span className="rounded-full bg-primary-fixed px-2 py-0.5 font-label-sm text-label-sm font-semibold text-on-primary-fixed-variant">
                    {data.ai.liveBadge}
                  </span>
                </div>
                <div className="space-y-space-xs rounded-lg bg-surface-container-low p-space-md">
                  <div className="flex items-center gap-space-xs font-label-sm text-label-sm font-semibold text-primary-container">
                    <Ms name="psychology" className="text-[16px]" />
                    <span>{data.ai.promptEyebrow}</span>
                  </div>
                  <p className="font-body-md text-body-md font-medium text-on-surface italic">
                    {data.ai.prompt}
                  </p>
                </div>
                <div className="space-y-space-sm rounded-lg bg-surface-container p-space-md">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="rounded bg-surface-container-lowest px-2 py-0.5 font-label-sm text-label-sm font-bold text-primary">
                        {data.ai.matchBadge}
                      </span>
                      <h4 className="mt-1 font-headline-sm text-headline-sm text-on-surface">
                        {data.ai.matchTitle}
                      </h4>
                      <span className="font-price-display text-price-display text-on-surface">
                        {data.ai.matchPrice}
                      </span>
                    </div>
                    <Ms name="verified" className="text-[28px] text-primary-container" />
                  </div>
                  <div className="space-y-1 rounded bg-surface-container-lowest p-space-sm">
                    <span className="font-label-sm text-label-sm font-semibold tracking-wider text-on-surface-variant uppercase">
                      {data.ai.whyLabel}
                    </span>
                    <p className="font-body-md text-body-md text-on-surface-variant">
                      {data.ai.whyBody}
                    </p>
                  </div>
                  <div className="flex items-center gap-space-sm rounded bg-secondary-fixed/40 p-space-sm">
                    <Ms name="info" className="shrink-0 text-[20px] text-secondary" />
                    <p className="font-label-sm text-label-sm text-on-secondary-fixed-variant">
                      <strong>Trade-Off Notice:</strong>{" "}
                      {data.ai.tradeOff.replace(/^Trade-Off Notice:\s*/, "")}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-2">
                    <span className="font-label-sm text-label-sm text-on-surface-variant">
                      {data.ai.source}
                    </span>
                    <button
                      type="button"
                      className="rounded-full bg-primary px-4 py-1.5 font-label-sm text-label-sm font-semibold text-on-primary transition-colors hover:bg-primary-container"
                    >
                      {data.ai.inspectCta}
                    </button>
                  </div>
                </div>
              </div>

              <div className="space-y-space-md pl-0 lg:col-span-6 lg:pl-space-md">
                <div className="space-y-space-xs">
                  <h3 className="font-headline-md text-headline-md text-on-surface">
                    {data.ai.principlesTitle}
                  </h3>
                  <p className="font-body-md text-body-md text-on-surface-variant">
                    {data.ai.principlesBlurb}
                  </p>
                </div>
                <div className="space-y-space-sm">
                  {data.ai.principles.map((pr) => (
                    <div
                      key={pr.title}
                      className="flex items-start gap-space-md rounded-lg p-space-sm transition-colors hover:bg-surface-container"
                    >
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-fixed text-primary">
                        <Ms name={pr.icon} className="text-[18px]" />
                      </span>
                      <div>
                        <h4 className="font-label-lg text-label-lg font-semibold text-on-surface">
                          {pr.title}
                        </h4>
                        <p className="font-body-md text-body-md text-on-surface-variant">{pr.body}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Categories */}
        <section className="w-full bg-surface-container-low px-margin-sm py-space-xl lg:px-margin">
          <div className="mx-auto max-w-[1440px] space-y-space-lg">
            <div className="flex flex-col justify-between gap-space-sm md:flex-row md:items-end">
              <div>
                <span className="font-label-sm text-label-sm font-bold tracking-widest text-primary-container uppercase">
                  {data.categories.eyebrow}
                </span>
                <h2 className="mt-1 font-headline-xl text-headline-xl text-on-surface">
                  {data.categories.title}
                </h2>
              </div>
              <p className="max-w-md font-body-md text-body-md text-on-surface-variant">
                {data.categories.blurb}
              </p>
            </div>
            <div className="grid grid-cols-1 gap-gutter md:grid-cols-2 lg:grid-cols-3">
              {data.categories.items.map((cat) => (
                <div
                  key={cat.title}
                  className="group relative overflow-hidden rounded-xl bg-surface-container-lowest shadow-sm transition-all hover:shadow-md"
                >
                  <div className="aspect-[16/10] overflow-hidden bg-surface-container">
                    <Image
                      src={cat.imageUrl}
                      alt={cat.imageAlt}
                      width={640}
                      height={400}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="space-y-space-xs p-space-md">
                    <span className="font-label-sm text-label-sm font-semibold tracking-wider text-primary uppercase">
                      {cat.eyebrow}
                    </span>
                    <h3 className="font-headline-sm text-headline-sm text-on-surface">{cat.title}</h3>
                    <p className="font-body-md text-body-md text-on-surface-variant">{cat.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Trust */}
        <section className="w-full px-margin-sm py-space-xl lg:px-margin" id="trust">
          <div className="mx-auto max-w-[1440px] space-y-space-xl">
            <div className="mx-auto max-w-2xl space-y-space-xs text-center">
              <span className="font-label-sm text-label-sm font-bold tracking-widest text-primary-container uppercase">
                {data.trust.eyebrow}
              </span>
              <h2 className="font-headline-xl text-headline-xl text-on-surface">{data.trust.title}</h2>
              <p className="font-body-lg text-body-lg text-on-surface-variant">{data.trust.blurb}</p>
            </div>
            <div className="grid grid-cols-1 gap-gutter md:grid-cols-2 lg:grid-cols-4">
              {data.trust.items.map((item) => (
                <div
                  key={item.title}
                  className="flex flex-col justify-between space-y-space-sm rounded-xl bg-surface-container-lowest p-space-lg shadow-sm"
                >
                  <div className="space-y-space-xs">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-container text-primary-container">
                      <Ms name={item.icon} className="text-[20px]" />
                    </span>
                    <h3 className="font-headline-sm text-headline-sm text-on-surface">{item.title}</h3>
                    <p className="font-body-md text-body-md leading-relaxed text-on-surface-variant">
                      {item.body}
                    </p>
                  </div>
                  <div className="pt-space-xs font-label-sm text-label-sm font-semibold tracking-wider text-primary uppercase">
                    {item.foot}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Journey */}
        <section className="w-full bg-surface-container-low px-margin-sm py-space-xl lg:px-margin">
          <div className="mx-auto max-w-[1440px] space-y-space-lg">
            <div className="max-w-2xl">
              <span className="font-label-sm text-label-sm font-bold tracking-widest text-primary-container uppercase">
                {data.journey.eyebrow}
              </span>
              <h2 className="mt-1 font-headline-xl text-headline-xl text-on-surface">
                {data.journey.title}
              </h2>
            </div>
            <div className="relative grid grid-cols-1 gap-space-md md:grid-cols-5">
              {data.journey.steps.map((step) => (
                <div
                  key={step.n}
                  className="flex flex-col justify-between space-y-space-xs rounded-xl bg-surface-container-lowest p-space-md shadow-sm"
                >
                  <div className="space-y-2">
                    <span className="font-headline-md text-headline-md font-light text-primary">
                      {step.n}
                    </span>
                    <h3 className="font-headline-sm text-headline-sm text-on-surface">{step.title}</h3>
                    <p className="font-body-md text-body-md text-on-surface-variant">{step.body}</p>
                  </div>
                  <span className="font-label-sm text-label-sm font-medium text-on-surface-variant">
                    {step.phase}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Team */}
        <section className="w-full px-margin-sm py-space-xl lg:px-margin" id="team">
          <div className="mx-auto max-w-[1440px] space-y-space-xl">
            <div className="flex flex-col justify-between gap-space-md md:flex-row md:items-end">
              <div className="max-w-2xl space-y-space-xs">
                <span className="font-label-sm text-label-sm font-bold tracking-widest text-primary-container uppercase">
                  {data.team.eyebrow}
                </span>
                <h2 className="font-headline-xl text-headline-xl text-on-surface">{data.team.title}</h2>
              </div>
              <p className="max-w-sm font-body-md text-body-md text-on-surface-variant">
                {data.team.blurb}
              </p>
            </div>
            <div className="grid grid-cols-1 gap-gutter md:grid-cols-3">
              {data.team.members.map((member) => (
                <div
                  key={member.role}
                  className="space-y-space-md rounded-xl bg-surface-container-lowest p-space-lg shadow-sm"
                >
                  <div className="relative aspect-square overflow-hidden rounded-lg bg-surface-container">
                    <Image
                      src={member.imageUrl}
                      alt={member.imageAlt}
                      fill
                      className="object-cover"
                      sizes="(max-width: 768px) 100vw, 33vw"
                    />
                    <div className="absolute bottom-3 left-3 rounded-full bg-surface-container-lowest/90 px-2.5 py-1 font-label-sm text-label-sm font-semibold text-on-surface">
                      {member.badge}
                    </div>
                  </div>
                  <div>
                    <h3 className="font-headline-sm text-headline-sm text-on-surface">{member.name}</h3>
                    <span className="mt-1 block font-label-sm text-label-sm font-semibold tracking-wider text-primary uppercase">
                      {member.role}
                    </span>
                    <p className="mt-2 font-body-md text-body-md text-on-surface-variant">
                      {member.bio}
                    </p>
                  </div>
                </div>
              ))}
            </div>
            <div className="space-y-space-md rounded-xl bg-surface-container-lowest p-space-xl shadow-sm">
              <div className="flex items-center justify-between pb-space-sm">
                <span className="font-label-sm text-label-sm font-bold tracking-widest text-primary-container uppercase">
                  {data.team.timelineEyebrow}
                </span>
                <span className="font-label-sm text-label-sm text-on-surface-variant">
                  {data.team.foundedLabel}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-space-lg pt-space-xs md:grid-cols-3">
                {data.team.milestones.map((ms) => (
                  <div key={ms.title} className="space-y-space-xs">
                    <span
                      className={`font-price-display text-price-display block ${
                        ms.yearTone === "muted" ? "text-on-surface-variant" : "text-primary"
                      }`}
                    >
                      {ms.year}
                    </span>
                    <h4 className="font-headline-sm text-headline-sm text-on-surface">{ms.title}</h4>
                    <p className="font-body-md text-body-md leading-relaxed text-on-surface-variant">
                      {ms.body}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="w-full px-margin-sm pb-space-xl lg:px-margin">
          <div className="relative mx-auto max-w-[1440px] space-y-space-md overflow-hidden rounded-xl bg-surface-container-lowest p-space-xl text-center shadow-xl lg:p-20">
            <div className="relative z-10 mx-auto max-w-3xl space-y-space-md">
              <span className="block font-label-sm text-label-sm font-bold tracking-[0.25em] text-primary-container uppercase">
                {data.cta.eyebrow}
              </span>
              <h2 className="font-headline-2xl text-headline-2xl leading-tight tracking-tight text-on-surface">
                {data.cta.title}
              </h2>
              <p className="mx-auto max-w-xl font-body-xl text-body-xl leading-relaxed text-on-surface-variant">
                {data.cta.body}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-space-md pt-space-sm">
                <Link
                  href={data.cta.primaryHref}
                  className="rounded-full bg-on-surface px-8 py-3.5 font-label-lg text-label-lg font-semibold text-surface shadow-md transition-all hover:bg-tertiary"
                >
                  {data.cta.primaryCta}
                </Link>
                <Link
                  href={data.cta.secondaryHref}
                  className="flex items-center gap-space-xs rounded-full bg-primary-container px-8 py-3.5 font-label-lg text-label-lg font-semibold text-on-primary shadow-md transition-all hover:bg-primary"
                >
                  <Ms name="auto_awesome" className="text-[18px]" />
                  <span>{data.cta.secondaryCta}</span>
                </Link>
              </div>
              <p className="pt-space-xs font-label-sm text-label-sm text-on-surface-variant">
                {data.cta.address}
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
