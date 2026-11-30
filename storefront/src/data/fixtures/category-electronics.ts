/**
 * DEVELOPMENT DESIGN FIXTURE — Category Details Page.html visual parity; not live inventory/SLA claims.
 */
import type { AvailabilityStatus } from "@/types/catalog";
import { categoryElectronicsMedia as m } from "./category-electronics-media";

export type CategoryElectronicsProduct = {
  id: string;
  slug: string;
  title: string;
  subtitle?: string;
  price: number;
  compareAtPrice?: number;
  /** Only rendered when the catalog provides review data. */
  rating?: number;
  reviewCount?: number;
  badge?: string;
  badgeTone?: "inverse" | "primary-fixed" | "surface" | "highest";
  imageUrl: string;
  imageAlt: string;
  /** Stock status from the catalog API; omitted for design-only items. */
  availability?: AvailabilityStatus;
  availabilityLabel?: string;
};

export const categoryElectronicsFixture = {
  slug: "electronics",
  title: "Electronics",
  totalItems: 64,

  hero: {
    eyebrow: "The Electronics Edit • 64 Curated Devices",
    title: "Technology for the Way You Live.",
    description:
      "Discover thoughtfully selected devices, intelligent essentials, and everyday technology designed to make more possible in modern Dhaka and beyond.",
    primaryCta: "Explore Electronics",
    secondaryCta: "Shop New Arrivals",
    stats: [
      { label: "Provenance", value: "100% Genuine" },
      { label: "Warranty", value: "2-Year Official" },
      { label: "Delivery", value: "Dhaka Same-Day" },
    ],
    imageUrl: m.heroWorkspace,
    imageAlt:
      "Sophisticated minimalist modern desk and study workspace in a Dhaka duplex penthouse.",
    imageBadge: "Curated by Dhaka Atelier Tech Salon",
  },

  subcategories: [
    { slug: "smartphones", title: "Smartphones", countLabel: "14 models", imageUrl: m.subSmartphone },
    { slug: "laptops", title: "Laptops", countLabel: "12 models", imageUrl: m.subLaptop },
    { slug: "headphones", title: "Headphones", countLabel: "18 models", imageUrl: m.subHeadphones },
    { slug: "wearables", title: "Wearables", countLabel: "9 models", imageUrl: m.subWearables },
    { slug: "cameras", title: "Cameras", countLabel: "6 models", imageUrl: m.subCameras },
    { slug: "gaming-gear", title: "Gaming Gear", countLabel: "11 models", imageUrl: m.subGaming },
    { slug: "smart-home", title: "Smart Home", countLabel: "5 models", imageUrl: m.subSmartHome },
    { slug: "power-hubs", title: "Power & Hubs", countLabel: "8 models", imageUrl: m.subPower },
  ],

  collections: {
    eyebrow: "Curated for Every Moment",
    title: "Thematic Ensembles",
    primary: {
      badge: "Atelier Productivity",
      title: "Work Smarter",
      description:
        "Curated for architects, executives, and creators in Dhaka who demand focus, speed, and tactile sensory clarity.",
      cta: "Explore Collection",
      imageUrl: m.collectionWork,
    },
    secondary: [
      {
        badge: "Acoustic Purity",
        title: "Sound, Perfected",
        cta: "Explore Audio",
        imageUrl: m.collectionAudio,
      },
      {
        badge: "Ambient Systems",
        title: "Connected Living",
        cta: "Explore Smart Living",
        imageUrl: m.collectionSmartLiving,
      },
    ],
  },

  aiBar: {
    eyebrow: "Shop Smarter with AI",
    title: "Tell Us What You Need.",
    description:
      "Describe your ideal device, compare options across technical specifications, or discover matching systems within your BDT budget.",
    placeholder:
      "Find a lightweight laptop under ৳80,000 for everyday remote work...",
    prompts: [
      "🎧 Best headphones for office calls in Gulshan",
      "📱 Compare smartphones under ৳50,000",
      "💻 Laptop for Figma & graphic design",
      "⌚ Smartwatch with 7-day battery life",
    ],
  },

  listing: {
    title: "Explore All Electronics",
    description:
      "64 devices selected for uncompromising performance, provenance, and aesthetic grace.",
    showingLabel: "Showing 1–12 of 64 pieces",
    activeFilters: [
      "Category: Electronics",
      "Subcategory: Audio",
      "Price: ৳15,000 – ৳60,000",
      "In Stock (Dhaka Hub)",
    ],
  },

  sidebar: {
    subcategories: [
      { label: "Smartphones", count: 14, checked: false },
      { label: "Laptops", count: 12, checked: false },
      { label: "Audio & Sound", count: 18, checked: true },
      { label: "Wearables", count: 9, checked: false },
      { label: "Cameras", count: 6, checked: false },
      { label: "Smart Home", count: 5, checked: false },
    ],
    brands: [
      { label: "Sony Maison", checked: true },
      { label: "Bang & Olufsen", checked: true },
      { label: "Apple", checked: false },
      { label: "Keychron", checked: false },
      { label: "Sennheiser", checked: false },
    ],
  },

  productsRow1: [
    {
      id: "el-sony",
      slug: "sony-wh-1000xm5-studio",
      title: "Sony WH-1000XM5 Studio",
      subtitle: "Industry-leading noise cancellation",
      price: 39900,
      compareAtPrice: 44900,
      rating: 4.8,
      reviewCount: 248,
      badge: "Atelier Winner",
      badgeTone: "inverse",
      imageUrl: m.productSonyXm5,
      imageAlt: "Sony WH-1000XM5 wireless ANC headphones",
    },
    {
      id: "el-keychron",
      slug: "keychron-q1-pro-wireless",
      title: "Keychron Q1 Pro Wireless",
      subtitle: "CNC Aluminum QMK/VIA Custom",
      price: 22500,
      rating: 4.9,
      reviewCount: 42,
      badge: "New Arrival",
      badgeTone: "primary-fixed",
      imageUrl: m.productKeychron,
      imageAlt: "Keychron Q1 Pro custom wireless mechanical keyboard",
    },
    {
      id: "el-beosound",
      slug: "bo-beosound-a1-gen-2",
      title: "B&O Beosound A1 Gen 2",
      subtitle: "True360 omnidirectional acoustic",
      price: 34500,
      rating: 4.9,
      reviewCount: 86,
      badge: "Danish Craft",
      badgeTone: "surface",
      imageUrl: m.productBeosound,
      imageAlt: "Bang and Olufsen Beosound A1 2nd Gen",
    },
    {
      id: "el-macbook",
      slug: "apple-macbook-air-15-m3",
      title: 'Apple MacBook Air 15" M3',
      subtitle: "16GB Unified / 512GB SSD",
      price: 165000,
      rating: 4.9,
      reviewCount: 114,
      badge: "Apple Silicon",
      badgeTone: "highest",
      imageUrl: m.productMacbook,
      imageAlt: "Apple MacBook Air M3 15-inch Starlight",
    },
  ] satisfies CategoryElectronicsProduct[],

  productsRow2: [
    {
      id: "el-klipsch",
      slug: "klipsch-the-three-plus-walnut",
      title: "Klipsch The Three Plus Walnut",
      subtitle: "Handcrafted luxury heritage audio",
      price: 42000,
      rating: 4.7,
      reviewCount: 31,
      badge: "Hi-Res Audio",
      badgeTone: "highest",
      imageUrl: m.productKlipsch,
      imageAlt: "Klipsch The Three Plus walnut speaker",
    },
    {
      id: "el-leica",
      slug: "leica-d-lux-7-street",
      title: "Leica D-Lux 7 Street Edition",
      subtitle: "Fast Summilux f/1.7 DC Vario lens",
      price: 138000,
      rating: 4.9,
      reviewCount: 19,
      badge: "Heritage Optics",
      badgeTone: "highest",
      imageUrl: m.productLeica,
      imageAlt: "Leica D-Lux 7 Street Edition camera",
    },
    {
      id: "el-dragonfly",
      slug: "audioquest-dragonfly-cobalt",
      title: "AudioQuest DragonFly Cobalt",
      subtitle: "ES9038Q2M DAC & audiophile amp",
      price: 32000,
      rating: 4.8,
      reviewCount: 64,
      badge: "Pure Studio",
      badgeTone: "primary-fixed",
      imageUrl: m.productDragonfly,
      imageAlt: "AudioQuest DragonFly Cobalt USB DAC",
    },
    {
      id: "el-wood-dock",
      slug: "studio-neat-dual-wood-dock",
      title: "Studio Neat Dual Wood Dock",
      subtitle: "Solid American walnut & brass weight",
      price: 9200,
      rating: 4.9,
      reviewCount: 92,
      badge: "Artisan Wood",
      badgeTone: "highest",
      imageUrl: m.productWoodDock,
      imageAlt: "Studio Neat walnut charging dock",
    },
  ] satisfies CategoryElectronicsProduct[],

  trending: [
    {
      badge: "18 Sold Today",
      badgeTone: "primary" as const,
      title: "DJI Osmo Pocket 3 Combo",
      price: 78500,
      imageUrl: m.trendDji,
    },
    {
      badge: "Rare Drop",
      badgeTone: "secondary" as const,
      title: "Teenage Eng. TP-7 Recorder",
      price: 142000,
      imageUrl: m.trendTp7,
    },
    {
      badge: "Fast Moving",
      badgeTone: "primary" as const,
      title: "Nothing Phone (2) Dark Gray",
      price: 68900,
      imageUrl: m.trendNothing,
    },
    {
      badge: "60h Battery",
      badgeTone: "primary" as const,
      title: "Sennheiser Momentum 4",
      price: 37500,
      imageUrl: m.trendMomentum,
    },
  ],

  editorial: {
    eyebrow: "The Connected Life",
    title: "Technology That Moves With You.",
    description:
      "In an era of relentless notifications, our curated tech essentials restore calm, tactile intimacy, and effortless connection within your home sanctuary.",
    cta: "Shop the Acoustic Living Edit",
    imageUrl: m.editorialConnectedLife,
  },

  guides: [
    {
      category: "Audio Engineering",
      readTime: "5 min read",
      title: "How to Choose the Right Active Noise Cancelling Headphones",
      excerpt:
        "Understanding Dhaka traffic attenuation, cabin pressure relief, and memory foam breathability in monsoon climates.",
      imageUrl: m.guideAnc,
    },
    {
      category: "Computing Power",
      readTime: "7 min read",
      title: "The Executive Laptop Guide for Multi-Tasking & Longevity",
      excerpt:
        "Apple Silicon vs. Intel Core Ultra architectures: battery life under demanding Figma, CAD, and spreadsheet workloads.",
      imageUrl: m.guideLaptop,
    },
    {
      category: "Audiophile Systems",
      readTime: "4 min read",
      title: "Audiophile DACs & Amps: Demystifying High-Res Sound",
      excerpt:
        "Bitrates, high impedance headphones, and how a USB DAC unlocks spatial realism from standard streaming files.",
      imageUrl: m.guideDac,
    },
  ],

  lifestyle: {
    eyebrow: "Algorithmic Synergy",
    title: "Selected for Your Lifestyle",
    description:
      "Because you explored studio noise cancellation, our engine synthesized 3 complementary desk companions.",
    bundleCta: "Add Complete Trio to Bag • Save ৳2,500",
    picks: [
      {
        match: "98% Match Rationale",
        title: "M&D Walnut Headphone Stand",
        note: "Protects headband memory foam",
        price: 9500,
        imageUrl: m.pickStand,
      },
      {
        match: "95% Match Rationale",
        title: "Nomad Rugged Leather Case",
        note: "Horween patina leather pairing",
        price: 6800,
        imageUrl: m.pickNomadCase,
      },
      {
        match: "99% Match Rationale",
        title: "Anker Prime 67W GaN Wall Charger",
        note: "Powers laptop & phones at once",
        price: 5400,
        imageUrl: m.pickAnker,
      },
    ],
  },

  trustPoints: [
    {
      title: "100% Genuine Atelier Stock",
      description:
        "Sourced direct from authorized manufacturers with verifiable serial provenance.",
    },
    {
      title: "3-Hour Dhaka Courier",
      description:
        "Dispatched via secure temperature-regulated white-glove transport in Gulshan, Banani, & Baridhara.",
    },
    {
      title: "Official 2-Year BD Warranty",
      description:
        "Immediate doorstep hardware swap and authentic parts servicing across Bangladesh.",
    },
    {
      title: "VIP Tech Concierge",
      description:
        "Direct private unboxing, firmware calibration, and audiophile tuning (+880 9612 000 888).",
    },
  ],
} as const;
