/**
 * Design/17 Blog.html — merchandising fixture for Design parity.
 */
import { journalDesignMedia as m } from "./journal-design-media";

export const journalDesignFixture = {
  breadcrumb: [
    { label: "Home", href: "/" as string | null },
    { label: "The Journal", href: null },
  ],
  tabs: [
    { label: "Journal Home", href: "/journal", active: true, dot: false },
    { label: "Technology & Acoustics", href: "/journal", active: false, dot: false },
    { label: "Home & Living", href: "/journal", active: false, dot: false },
    { label: "Heritage Handlooms", href: "/journal", active: false, dot: false },
    { label: "Fine Leathercraft", href: "/journal", active: false, dot: false },
    { label: "Buying Guides", href: "/journal", active: false, dot: true },
    { label: "Curated Editions", href: "/journal", active: false, dot: false },
  ],
  issue: "Issue No. 04 · Winter/Spring 2026",
  intro: {
    badge: "The ShopMind Editorial · Issue No. 04",
    titleLead: "Ideas Worth Exploring.",
    titleItalic: "Good Taste. Better Decisions.",
    blurb:
      "Authoritative perspectives, technical buying guides, and artisanal craft profiles curated for connoisseurs across Dhaka, Chittagong, and the global diaspora.",
  },
  cover: {
    imageUrl: m.coverWorkspace,
    imageAlt:
      "Gulshan penthouse workspace with teak panels, Sony WH-1000XM5, ceramic pottery, and monstera",
    badgeRead: "Cover Story · 8 Min Read",
    badgeShop: "Shoppable Editorial (3 Pieces)",
    photoCredit: "Atelier Photography: Tanvir Studio, Gulshan-2",
    lens: "35mm Summilux F/1.4",
    category: "Acoustic Engineering & Architectural Living",
    title: "The Art of a Better Workspace: Crafting Quietude in Dhaka's Dynamic Rhythm",
    body: "How bespoke acoustic dampening, tactile solid Chittagong teak, and precision ANC engineering coalesce into an uncompromising sanctuary of deep focus amid Gulshan's vibrant avenues.",
    authorInitials: "TA",
    author: "Tanvir Ahsan",
    authorMeta: "Architecture & Acoustic Director · 14 Feb 2026",
    capsuleEyebrow: "Featured in this room",
    capsuleVerified: "Atelier Verified",
    products: [
      {
        icon: "headphones",
        name: "Sony WH-1000XM5 ANC Headset",
        price: "৳39,900",
        href: "/products/sony-wh-1000xm5",
      },
      {
        icon: "light",
        name: "Studio Dhaka Fluted Clay Lamp",
        price: "৳3,200",
        href: "/shop",
      },
    ],
    readHref: "/journal/choosing-commute-headphones",
    readCta: "Read Complete Story →",
    saveCta: "Save Story",
  },
  editorsPick: {
    eyebrow: "Curated Essentials",
    title: "Stories We Love",
    blurb:
      "Deep investigative essays on material longevity, acoustics, and preserving timeless artisanal rituals.",
    stories: [
      {
        imageUrl: m.storyMonsoon,
        imageAlt: "Open-back audiophile headphones on raw linen with amber studio light",
        badge: "Buying Advice · 5 min read",
        category: "Technology & Care",
        categoryTone: "secondary" as const,
        title: "Lossless in the Monsoon: Protecting Audiophile Gear in 80%+ Humidity",
        excerpt:
          "A rigorous deep-dive into synthetic protein leathers, moisture-shielded acoustic drivers, and desiccant protocol for Dhaka’s subtropical wet seasons.",
        author: "By Saadman Kabir",
        href: "/journal/choosing-commute-headphones",
      },
      {
        imageUrl: m.storyCeramic,
        imageAlt: "Terracotta and charcoal ceramic vases on stone pedestal",
        badge: "Atelier Spotlight · 7 min read",
        category: "Contemporary Homeware",
        categoryTone: "primary-container" as const,
        title: "Earth & Kiln: The Rise of Dhaka’s Contemporary Ceramic Movement",
        excerpt:
          "Visiting the Hazaribagh & Mirpur workshops reviving indigenous alluvial clay into stark, modern functional sculpture for thoughtful homes.",
        author: "By Farah Naz",
        href: "/journal/home-rituals-stoneware",
      },
      {
        imageUrl: m.storyJamdani,
        imageAlt: "Macro Jamdani handloom weave with golden zari threads",
        badge: "Heritage Craft · 6 min read",
        category: "Textile Provenance",
        categoryTone: "secondary" as const,
        title: "The Mathematics of Jamdani: Sonargaon’s Living Loom Geometry",
        excerpt:
          "Decoding the generational algorithmic codes and counted-thread geometries preserved without written graphs by National Award-winning master weavers.",
        author: "By Nawrin Morshed",
        href: "/journal/festive-jamdani-care",
      },
    ],
  },
  disciplines: {
    title: "Explore by Discipline",
    hubLabel: "5 Signature Hubs",
    tiles: [
      {
        icon: "graphic_eq",
        iconTone: "primary" as const,
        title: "Acoustic Architecture",
        meta: "14 Stories · 4 Guides",
        href: "/journal",
      },
      {
        icon: "potted_plant",
        iconTone: "secondary" as const,
        title: "Tactile Homeware",
        meta: "9 Stories · 2 Guides",
        href: "/journal",
      },
      {
        icon: "texture",
        iconTone: "primary-container" as const,
        title: "Heritage Silk & Weave",
        meta: "12 Stories · 3 Guides",
        href: "/journal",
      },
      {
        icon: "cases",
        iconTone: "tertiary" as const,
        title: "Vegetable-Tanned Leather",
        meta: "8 Stories · 2 Guides",
        href: "/journal",
      },
      {
        icon: "keyboard",
        iconTone: "primary" as const,
        title: "Bespoke Keyboards",
        meta: "6 Stories · 1 Guide",
        href: "/journal",
        wide: true,
      },
    ],
  },
  guides: {
    eyebrow: "Objective Buying Advisory",
    title: "Guides for Better Decisions",
    blurb:
      "Uncompromising technical benchmarks, real-world Dhaka testing, and zero sponsored commercial filler.",
    sortLabel: "Most Comprehensive",
    cards: [
      {
        badge: "Acoustics Benchmark",
        badgeTone: "primary" as const,
        readTime: "12 min comprehensive read",
        title: "The Flagship Noise-Cancelling Benchmark (2026 Edition)",
        body: "Comparing Sony XM5 vs B&O Beoplay H95 vs Bowers & Wilkins Px7 S2e specifically tuned for suppressing high-frequency rickshaw bell ring and diesel bus drone.",
        metricIcon: "tune",
        metricTone: "primary" as const,
        metricLabel: "Dhaka Traffic Mic Score: Tested at Banani 11",
        metricValue: "XM5 Tops (9.4/10)",
        verified: "Verified by Audio Lab Gulshan",
        href: "/journal/choosing-commute-headphones",
      },
      {
        badge: "Material Provenance",
        badgeTone: "secondary" as const,
        readTime: "8 min practical read",
        title: "The Connoisseur’s Guide to Full-Grain Bangladeshi Leather",
        body: "Understanding pull-up vs aniline finishes, chrome-free mimosa-bark tanning, and essential monsoon conditioning protocols for heirloom bags.",
        metricIcon: "checklist",
        metricTone: "secondary" as const,
        metricLabel: "Tannery Quality & Patina Inspection Checklist",
        metricValue: "5 Key Tests",
        verified: "Savar Tannery Estate Protocol",
        href: "/journal",
      },
      {
        badge: "Executive Tech",
        badgeTone: "neutral" as const,
        readTime: "10 min acoustic guide",
        title: "Mechanical Keyboards for the Modern Executive",
        body: "Gasket mount vs top mount dampening, CNC aerospace aluminum anodization, and silent tactile switches engineered for discrete boardroom calls.",
        metricIcon: "volume_down",
        metricTone: "neutral" as const,
        metricLabel: "Acoustic Decibel & Clack Frequency Matrix",
        metricValue: "< 38 dB Silent",
        verified: "ShopMind Studio Testbench",
        href: "/journal",
      },
      {
        badge: "Heritage Authentication",
        badgeTone: "secondary" as const,
        readTime: "9 min collector read",
        title: "Authenticating GI-Certified Tangail & Jamdani Silk",
        body: "Thread count verification via loupe, natural botanical dye burn test, and how to verify cryptographic atelier QR provenance seals.",
        metricIcon: "qr_code_scanner",
        metricTone: "secondary" as const,
        metricLabel: "GI Certificate & Loom Weft Provenance Guide",
        metricValue: "100% Non-Synthetic",
        verified: "Sonargaon Guild Certified",
        href: "/journal/festive-jamdani-care",
      },
    ],
  },
  decoder: {
    eyebrow: "Material & Tech Intelligence",
    title: "Understand Before You Buy",
    blurb: "We dissect the engineering jargon so you never pay for marketing gimmicks.",
    cards: [
      {
        icon: "equalizer",
        iconTone: "primary" as const,
        title: "Active Noise Cancellation vs Low-Frequency Rumble",
        body: "Feedforward vs feedback microphones: how phase inversion cancels ambient traffic rumble (below 300Hz) while leaving human speech legible.",
        kind: "spectrum" as const,
      },
      {
        icon: "speed",
        iconTone: "neutral" as const,
        title: "LDAC vs aptX Lossless: The 990kbps Reality",
        body: "Standard AAC Bluetooth compresses dynamic range to 256kbps. High-res LDAC transmits triple the harmonic richness for lossless 24-bit studio masters.",
        kind: "bars" as const,
      },
      {
        icon: "history_edu",
        iconTone: "secondary" as const,
        title: "Vegetable vs Chrome Leather: 5-Year Patina",
        body: "Chrome tanning cracks over 3 years; vegetable tanning absorbs human skin oils and oxidation, building an inimitable caramel amber patina that strengthens over decades.",
        kind: "patina" as const,
      },
    ],
  },
  livingEdit: {
    imageUrl: m.livingEdit,
    imageAlt: "Dhaka penthouse study overlooking Gulshan lake at twilight",
    eyebrow: "The Modern Living Edit",
    title: "Live Beautifully. Choose Thoughtfully.",
    body: "Every object in your sanctuary should justify its presence through exceptional material integrity, unforced beauty, and enduring utility.",
    cta: "Explore The Workspace Collection (18 Curated Pieces)",
    href: "/shop",
  },
  ai: {
    badge: "Lumière Editorial Intelligence",
    title: "Find the Exact Guide or Story for Your Needs",
    blurb:
      "Natural language synthesis combining our complete editorial archive with real-time atelier inventory.",
    suggestLabel: "Suggested Questions to Ask Lumière:",
    chips: [
      '"Which headphones isolate rickshaw bells & traffic noise best?"',
      '"How do I care for full-grain leather during rainy season?"',
      '"Explain the difference between keyboard switch dampening materials"',
      '"What makes Sonargaon 200-count Jamdani worth ৳45,000?"',
    ],
    answerEyebrow: "Synthesized from 3 Verified Editorial Benchmarks:",
    latency: "Generated in 0.42s",
    answerBeforeSony:
      '"For dense Dhaka urban noise, the ',
    answerSony: "Sony WH-1000XM5",
    answerMid:
      " outperforms rivals by 4.2dB in the 1kHz–3kHz upper-mid spectrum (where metal bells and high-pitched engine squeals reside) thanks to dual V1 processors. For acoustic warmth and luxury materials, however, the ",
    answerBo: "B&O Beoplay H95",
    answerAfter:
      ' offers lambskin memory foam that creates a superior passive ear seal."',
    sources: [
      { label: "Gulshan Acoustic Benchmark 2026", href: "/journal/choosing-commute-headphones" },
      { label: "ANC Driver Analysis", href: "/journal" },
    ],
    matrixCta: "Open Full AI Comparative Matrix",
    matrixHref: "/ai",
  },
  newsletter: {
    title: "Good Ideas, Delivered.",
    body: "A fortnightly dispatch on design culture, acoustic engineering, artisanal heritage, and considered living. No sales spam. Ever.",
    placeholder: "Enter your preferred email address",
    cta: "Request Dispatch",
    finePrint:
      "Private & confidential. Unsubscribe at any time with 1-click. Read by 14,000+ patrons in Dhaka, Chittagong, London, and New York.",
  },
  assurance: [
    {
      icon: "verified_user",
      title: "Direct Provenance",
      subtitle: "Guild & Brand Authorized",
    },
    {
      icon: "package_2",
      title: "Inspection on Arrival",
      subtitle: "Examine Prior to Payment",
    },
    {
      icon: "shield",
      title: "Bangladesh Warranty",
      subtitle: "Official Local Atelier Support",
    },
    {
      icon: "support_agent",
      title: "Concierge Liaison",
      subtitle: "Dedicated Gulshan Desk",
    },
  ],
} as const;

export type JournalDesignFixture = typeof journalDesignFixture;
