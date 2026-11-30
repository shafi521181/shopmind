/**
 * Non-transactional Deals page chrome only (labels, hero media, section titles).
 * Never includes product prices, stock, discount %, or offer counts — those come from live catalog APIs.
 */
import { dealsDesignFixture as full } from "./deals-design";

export const dealsDesignChrome = {
  hero: {
    badge: full.hero.badge,
    titleLead: full.hero.titleLead,
    titleAccent: full.hero.titleAccent,
    ctaPrimary: full.hero.ctaPrimary,
    heroUrl: full.hero.heroUrl,
    collageAlt: full.hero.collageAlt,
    collageCaption: full.hero.collageCaption,
  },
  categories: {
    eyebrow: full.categories.eyebrow,
    title: full.categories.title,
  },
  ai: {
    title: full.ai.title,
  },
  catalog: {
    eyebrow: full.catalog.eyebrow,
    title: full.catalog.title,
  },
} as const;
