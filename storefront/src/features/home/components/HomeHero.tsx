"use client";

import Image from "next/image";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import type { HomepageHeroContent, HomepageHeroSlide } from "@/types/homepage";
import { ArrowRight, Sparkles } from "@/components/icons";
import styles from "./HomeHero.module.css";

function toSlides(hero: HomepageHeroContent): HomepageHeroSlide[] {
  if (hero.slides && hero.slides.length > 0) return hero.slides;
  return [
    {
      id: "hero-single",
      eyebrow: hero.eyebrow,
      title: hero.title,
      titleEmphasis: hero.titleEmphasis,
      description: hero.description,
      imageUrl: hero.imageUrl,
      imageAlt: hero.imageAlt,
      primaryCta: hero.primaryCta,
      secondaryCta: hero.secondaryCta,
      volumeLabel: hero.volumeLabel,
    },
  ];
}

export function HomeHero({ hero }: { hero: HomepageHeroContent }) {
  const slides = useMemo(() => toSlides(hero), [hero]);
  const count = slides.length;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [copyKey, setCopyKey] = useState(0);
  const autoplay = hero.autoplay !== false && count > 1;
  const intervalMs = Math.max(3500, hero.intervalMs ?? 6500);
  const active = slides[index] ?? slides[0]!;
  const pointerStart = useRef<number | null>(null);

  const goTo = useCallback(
    (next: number) => {
      setIndex(((next % count) + count) % count);
      setCopyKey((key) => key + 1);
    },
    [count],
  );

  const goPrev = useCallback(() => goTo(index - 1), [goTo, index]);
  const goNext = useCallback(() => goTo(index + 1), [goTo, index]);

  useEffect(() => {
    setIndex(0);
    setCopyKey((key) => key + 1);
  }, [slides]);

  useEffect(() => {
    if (!autoplay || paused || count <= 1) return;
    const id = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % count);
      setCopyKey((key) => key + 1);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [autoplay, paused, count, intervalMs, index]);

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    pointerStart.current = event.clientX;
  };

  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (pointerStart.current == null || count <= 1) return;
    const delta = event.clientX - pointerStart.current;
    pointerStart.current = null;
    if (Math.abs(delta) < 48) return;
    if (delta > 0) goPrev();
    else goNext();
  };

  const primary = active.primaryCta ?? hero.primaryCta;
  const secondary = active.secondaryCta ?? hero.secondaryCta;

  return (
    <section
      className="relative w-full overflow-hidden bg-surface"
      aria-labelledby="home-hero-heading"
      data-hero-slider="ecommerce"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setPaused(false);
        }
      }}
    >
      <div className="container-shop py-2 md:py-3">
        <div
          className={`${styles.stage} ${hovered ? styles.stageHovered : ""}`}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerCancel={() => {
            pointerStart.current = null;
          }}
        >
          <div className={styles.media} aria-live="polite">
            {slides.map((slide, i) => (
              <div
                key={slide.id}
                className={`${styles.slide} ${i === index ? styles.slideActive : ""}`}
                aria-hidden={i === index ? undefined : true}
              >
                <Image
                  src={slide.imageUrl}
                  alt={slide.imageAlt}
                  fill
                  priority={i === 0}
                  sizes="(max-width: 768px) 100vw, (max-width: 1280px) 100vw, 1440px"
                  className={styles.image}
                />
              </div>
            ))}
            <div className={styles.veil} />
            <div className={styles.shine} aria-hidden />
          </div>

          {count > 1 ? (
            <>
              <button
                type="button"
                className={`${styles.navEdge} ${styles.navPrev}`}
                onClick={goPrev}
                aria-label="Previous slide"
              >
                ←
              </button>
              <button
                type="button"
                className={`${styles.navEdge} ${styles.navNext}`}
                onClick={goNext}
                aria-label="Next slide"
              >
                →
              </button>
            </>
          ) : null}

          <div className={styles.content}>
            <span className="inline-flex w-fit items-center gap-2 rounded-full bg-black/35 px-3 py-1 text-[length:var(--text-label-sm)] font-semibold uppercase tracking-[0.08em] text-white shadow-[0_8px_24px_rgba(0,0,0,0.25)] backdrop-blur-md">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-secondary-container" />
              {active.volumeLabel ?? hero.volumeLabel ?? "Curated drop"}
            </span>

            <div key={copyKey} className={`${styles.copy} ${styles.copyEnter}`}>
              <span className="inline-flex items-center gap-1.5 text-[length:var(--text-label-md)] font-semibold uppercase tracking-[0.12em] text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.55)]">
                <Sparkles className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden />
                {active.eyebrow ?? hero.eyebrow}
              </span>
              <h1
                id="home-hero-heading"
                className="typo-editorial text-[clamp(1.95rem,5.2vw,3.55rem)] leading-[1.04] tracking-[-0.02em] text-white drop-shadow-[0_4px_18px_rgba(0,0,0,0.45)]"
              >
                {active.title}
                {active.titleEmphasis ? (
                  <>
                    {" "}
                    <span className="font-normal italic text-white/90">{active.titleEmphasis}</span>
                  </>
                ) : null}
              </h1>
              {active.description ? (
                <p className="w-full max-w-xl text-[length:var(--text-body-md)] leading-relaxed text-white/90 drop-shadow-[0_2px_12px_rgba(0,0,0,0.4)] md:text-[length:var(--text-body-lg)]">
                  {active.description}
                </p>
              ) : null}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href={primary.href}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-white px-6 text-[length:var(--text-label-lg)] font-semibold text-inverse shadow-[var(--shadow-soft)] transition duration-300 hover:-translate-y-0.5 hover:bg-warm-ivory"
                >
                  {primary.label}
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden />
                </Link>
                <Link
                  href={secondary.href}
                  className="inline-flex min-h-11 items-center justify-center rounded-full bg-white/12 px-6 text-[length:var(--text-label-lg)] font-medium text-white backdrop-blur-md transition duration-300 hover:bg-white/22"
                >
                  {secondary.label}
                </Link>
              </div>
            </div>

            {count > 1 ? (
              <div className={styles.controls} aria-label="Hero slides" role="group">
                <div className={styles.mobileNav}>
                  <button type="button" className={styles.mobileBtn} onClick={goPrev} aria-label="Previous slide">
                    ←
                  </button>
                  <button type="button" className={styles.mobileBtn} onClick={goNext} aria-label="Next slide">
                    →
                  </button>
                </div>
                <div className={styles.meter}>
                  <div className={styles.progressTrack} aria-hidden>
                    <div
                      key={`${index}-${paused ? "paused" : "run"}-${copyKey}`}
                      className={`${styles.progressFill} ${
                        autoplay && !paused ? styles.progressRunning : ""
                      }`}
                      style={
                        autoplay && !paused
                          ? { animationDuration: `${intervalMs}ms` }
                          : { width: paused ? undefined : "0%" }
                      }
                    />
                  </div>
                  <div className={styles.dots}>
                    {slides.map((slide, i) => (
                      <button
                        key={slide.id}
                        type="button"
                        onClick={() => goTo(i)}
                        aria-label={`Go to slide ${i + 1}`}
                        aria-current={i === index ? "true" : undefined}
                        className={`${styles.dot} ${i === index ? styles.dotActive : ""}`}
                      />
                    ))}
                  </div>
                  <span className={styles.counter}>
                    {String(index + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
                  </span>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
