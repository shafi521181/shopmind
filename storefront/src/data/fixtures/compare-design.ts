/**
 * Design/10.Product Comparison.html — merchandising fixture for Design parity.
 */
import { compareDesignMedia as m } from "./compare-design-media";

export type CompareSpecCell = {
  text: string;
  note?: string;
  tone?: "primary" | "emerald" | "secondary" | "default";
  icon?: "check" | "star" | null;
};

export type CompareSpecRow = {
  label: string;
  diff: boolean;
  cells: [CompareSpecCell, CompareSpecCell, CompareSpecCell];
};

export const compareDesignFixture = {
  breadcrumb: [
    { label: "Home", href: "/" as string | null },
    { label: "My Account", href: "/account" as string | null },
    { label: "Wishlist", href: "/wishlist" as string | null },
    { label: "Product Comparison Studio", href: null },
  ],
  header: {
    badge: "The Comparison Edit · ShopMind AI Intelligence",
    title: "Find Your Perfect Acoustic Companion.",
    body: "An objective, side-by-side analysis of design craft, acoustic engineering, and daily practicality in Dhaka's vibrant urban landscape.",
  },
  domain: {
    label: "Active Domain:",
    value: "Premium Noise-Cancelling Headphones",
    meta: "3 models compared (1 open audition slot)",
    status: "Neural Acoustic Matrix Active",
  },
  products: [
    {
      id: "sony",
      verdict: "AI Verdict: Best for Daily Commute",
      verdictTone: "primary" as const,
      imageUrl: m.sonyXm5,
      imageAlt: "Sony WH-1000XM5 wireless headphones in silver platinum",
      brand: "Sony Maison Audio",
      name: "WH-1000XM5 Wireless ANC",
      price: "৳39,900",
      comparePrice: "৳42,500",
      priceBadge: "-6% Drop",
      priceBadgeTone: "secondary" as const,
      rating: "4.9",
      reviews: "(142 verified Dhaka audiophiles)",
      stock: "In Stock · 3-Hour Gulshan Express",
      bagCta: "Add to Bag — ৳39,900",
      pdpHref: "/products/sony-wh-1000xm5",
      colLabel: "Sony WH-1000XM5",
    },
    {
      id: "bw",
      verdict: "AI Verdict: Best Audiophile Craft",
      verdictTone: "secondary" as const,
      imageUrl: m.bwPx7,
      imageAlt: "Bowers & Wilkins Px7 S2e headphones in Anthracite Black",
      brand: "B&W Sound Atelier",
      name: "Px7 S2e Over-Ear Acoustics",
      price: "৳46,500",
      comparePrice: null,
      priceBadge: "VIP Signature Drop",
      priceBadgeTone: "primary" as const,
      rating: "4.8",
      reviews: "(89 verified reviews)",
      stock: "In Stock · Atelier Central Hub",
      bagCta: "Add to Bag — ৳46,500",
      pdpHref: "/shop",
      colLabel: "B&W Px7 S2e",
    },
    {
      id: "senn",
      verdict: "AI Verdict: Best Value & Battery",
      verdictTone: "neutral" as const,
      imageUrl: m.sennheiserAccentum,
      imageAlt: "Sennheiser Accentum wireless headphones in matte black",
      brand: "Sennheiser Atelier",
      name: "Accentum Wireless ANC",
      price: "৳18,500",
      comparePrice: null,
      priceBadge: "Smart Price Choice",
      priceBadgeTone: "emerald" as const,
      rating: "4.7",
      reviews: "(118 verified reviews)",
      stock: "In Stock · Dhaka Hub",
      bagCta: "Add to Bag — ৳18,500",
      pdpHref: "/shop",
      colLabel: "Sennheiser Accentum",
    },
  ],
  emptySlot: {
    title: "Audition a 4th Model",
    body: "Pick from your saved wishlist or let AI recommend relevant peers.",
    browseCta: "Browse Catalogue",
    browseHref: "/shop",
    peersLabel: "Suggested Peers:",
    peers: ["Bose QuietComfort Ultra", "Apple AirPods Max (USB-C)"],
  },
  ai: {
    eyebrow: "ShopMind AI Editorial Analysis & Lifestyle Fit",
    title: "Which Acoustic Profile Fits Your Everyday Routine?",
    pillars: [
      {
        label: "Acoustic Purity",
        labelTone: "secondary" as const,
        icon: "graphic_eq",
        title: "B&W Px7 S2e Leads",
        body: "Engineered with 40mm bio-cellulose dynamic drivers & bespoke 24-bit DSP. Offers breathtaking separation for classical, rabindra sangeet, and live jazz sessions.",
        scoreLabel: "Acoustic Fidelity Score:",
        score: "9.8 / 10",
      },
      {
        label: "Dhaka Commute Isolation",
        labelTone: "primary" as const,
        icon: "noise_aware",
        title: "Sony WH-1000XM5 Dominates",
        body: "Dual V1/QN1 chipset with 8 beam-steered microphones isolates dense urban sonic clutter—cancelling rickshaw bells, construction, and traffic hum by an impressive 94%.",
        scoreLabel: "Isolation Index:",
        score: "9.9 / 10",
      },
      {
        label: "Endurance & Value",
        labelTone: "tertiary" as const,
        icon: "battery_charging_full",
        title: "Sennheiser Accentum Excels",
        body: "Phenomenal 50-hour battery reserve on a single charge. Featherweight at 222g, making it the most sensible long-haul choice for busy office professionals at ৳18,500.",
        scoreLabel: "Value Quotient:",
        score: "9.4 / 10",
      },
    ],
    placeholder:
      "Ask Lumière AI anything: 'Which one survives Dhaka summer humidity better?'",
    chips: [
      "Best microphone for Zoom calls in traffic?",
      "Ear cushion durability in Dhaka humidity?",
      "Is B&W worth the ৳6,600 premium over Sony?",
    ],
    chipQueries: [
      "Which has the clearest microphone for Zoom calls in heavy traffic?",
      "How do ear cushions hold up in Dhaka humid monsoon weather?",
      "Is B&W worth the ৳6,600 premium over the Sony XM5?",
    ],
  },
  specs: {
    title: "Architectural & Acoustic Blueprint",
    blurb: "Laboratory measured parameters verified through Atelier Benchmarks.",
    groups: [
      {
        title: "GROUP A · OVERVIEW & HARDWARE CRAFT",
        icon: "precision_manufacturing",
        rows: [
          {
            label: "Driver Size & Type",
            diff: true,
            cells: [
              { text: "30mm Carbon Fiber Dome" },
              {
                text: "40mm Bio-Cellulose Custom Dynamic",
                tone: "primary" as const,
              },
              { text: "37mm Dynamic Transducer" },
            ],
          },
          {
            label: "Materials & Finish",
            diff: true,
            cells: [
              { text: "Recycled Acrylonitrile Polymer, Soft-Fit Leatherette" },
              {
                text: "Cast Aluminum Arms, Fine Nappa Leather",
                tone: "primary" as const,
              },
              { text: "Matte Polycarbonate, Memory Foam Leatherette" },
            ],
          },
          {
            label: "Chassis Weight",
            diff: true,
            cells: [
              { text: "250g", note: "(Balanced)" },
              {
                text: "307g",
                note: "(Substantial luxury feel)",
                tone: "primary" as const,
              },
              {
                text: "222g (Featherweight champion)",
                tone: "emerald" as const,
              },
            ],
          },
          {
            label: "Foldability & Travel Form",
            diff: false,
            cells: [
              { text: "Fold-Flat with Slim Case" },
              { text: "Fold-Flat with Molded Atelier Case" },
              { text: "Fold-Flat Swivel Cups" },
            ],
          },
        ] satisfies CompareSpecRow[],
      },
      {
        title: "GROUP B · ACOUSTIC PERFORMANCE & NOISE CANCELLATION",
        icon: "hearing",
        rows: [
          {
            label: "ANC Architecture",
            diff: true,
            cells: [
              {
                text: "Dual-Chip Auto NC Optimizer (8 Mics)",
                tone: "primary" as const,
              },
              { text: "Hybrid ANC Matrix (6 Mics)" },
              { text: "Hybrid ANC (2 Beamforming Mics)" },
            ],
          },
          {
            label: "Wireless Codec Engine",
            diff: true,
            cells: [
              { text: "LDAC, AAC, SBC (Hi-Res Certified)" },
              {
                text: "aptX Adaptive, aptX HD, AAC, SBC (24-bit/48kHz)",
                tone: "secondary" as const,
              },
              { text: "aptX, aptX HD, AAC, SBC" },
            ],
          },
          {
            label: "Frequency Response Range",
            diff: true,
            cells: [
              { text: "4 Hz – 40,000 Hz", tone: "primary" as const },
              { text: "10 Hz – 30,000 Hz" },
              { text: "10 Hz – 22,000 Hz" },
            ],
          },
          {
            label: "Ambient Passthrough Mode",
            diff: false,
            cells: [
              { text: "Yes · Quick Attention Speak-to-Chat" },
              { text: "Yes · Natural Voice Pass" },
              { text: "Yes · 1-Touch Transparency" },
            ],
          },
        ] satisfies CompareSpecRow[],
      },
      {
        title: "GROUP C · BATTERY ENDURANCE & CHARGING VELOCITY",
        icon: "bolt",
        rows: [
          {
            label: "Playback Time (ANC Active)",
            diff: true,
            cells: [
              { text: "30 Hours" },
              { text: "30 Hours" },
              {
                text: "50 Hours (Category Benchmark)",
                tone: "emerald" as const,
              },
            ],
          },
          {
            label: "Fast Charge Quick Burst",
            diff: true,
            cells: [
              { text: "3 min = 3 hours playback", tone: "primary" as const },
              { text: "15 min = 7 hours playback" },
              { text: "10 min = 5 hours playback" },
            ],
          },
          {
            label: "Port Interface",
            diff: false,
            cells: [
              { text: "USB-C PD" },
              { text: "USB-C (Audio + Charge)" },
              { text: "USB-C Standard" },
            ],
          },
        ] satisfies CompareSpecRow[],
      },
      {
        title: "GROUP D · BANGLADESH ATELIER CARE & CONCIERGE",
        icon: "verified",
        rows: [
          {
            label: "Warranty Coverage",
            diff: false,
            cells: [
              { text: "2-Year Official BD Replacement Guarantee" },
              { text: "2-Year Official Global Atelier Warranty" },
              { text: "2-Year Official Distributor Warranty" },
            ],
          },
          {
            label: "Gulshan Concierge Doorstep Demo",
            diff: true,
            cells: [
              { text: "Eligible", icon: "check" as const },
              {
                text: "VIP In-Home Audition Available",
                tone: "primary" as const,
                icon: "star" as const,
              },
              { text: "Standard Courier Delivery" },
            ],
          },
          {
            label: "Dhaka Monsoon Humidity Rating",
            diff: true,
            cells: [
              { text: "Sweat-Resistant Synthetic Membrane" },
              { text: "Treated Nappa + Protective Hard Case" },
              { text: "High-Durability Polymer Seals" },
            ],
          },
        ] satisfies CompareSpecRow[],
      },
    ],
  },
  alternatives: {
    eyebrow: "Alternative Curations",
    title: "Explore Worthy Contenders",
    browseLabel: "Browse All 28 Noise-Cancelling Models",
    browseHref: "/shop",
    items: [
      {
        imageUrl: m.audioTechnica,
        imageAlt: "Audio-Technica ATH-M50xBT2 wireless headphones",
        eyebrow: "Studio Precision",
        name: "Audio-Technica ATH-M50xBT2",
        price: "৳19,500",
      },
      {
        imageUrl: m.boseQc45,
        imageAlt: "Bose QuietComfort 45 headphones",
        eyebrow: "Supreme Comfort",
        name: "Bose QuietComfort 45",
        price: "৳34,000",
      },
      {
        imageUrl: m.shureAonic,
        imageAlt: "Shure AONIC 50 Gen 2 headphones",
        eyebrow: "Spatial Studio Audio",
        name: "Shure AONIC 50 Gen 2",
        price: "৳41,000",
      },
    ],
  },
  trust: [
    {
      icon: "verified",
      title: "100% Authentic Ateliers",
      body: "Verified direct manufacturer provenance",
    },
    {
      icon: "electric_moped",
      title: "Dhaka 3-Hour Express",
      body: "White-glove delivery in Gulshan & Banani",
    },
    {
      icon: "headset_mic",
      title: "In-Home Audition VIP",
      body: "Try up to 2 models at your doorstep",
    },
    {
      icon: "sync_saved_locally",
      title: "Official BD Warranties",
      body: "Zero hassle instant servicing desks",
    },
  ],
} as const;

export type CompareDesignFixture = typeof compareDesignFixture;
