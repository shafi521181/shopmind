/**
 * Design/04. Product Details.html — Sony WH-1000XM5 merchandising fixture.
 * Visual Design parity only; not live inventory/warranty/delivery facts.
 */
import { productDetailsMedia as m } from "./product-details-media";

export const PRODUCT_DETAILS_DESIGN_SLUGS = [
  "sony-wh-1000xm5",
  "sony-wh-1000xm5-studio",
] as const;

export type ProductDetailsGalleryItem = {
  id: string;
  label: string;
  imageUrl: string;
  imageAlt: string;
  kind: "image" | "reel";
};

export type ProductDetailsColor = {
  id: string;
  name: string;
  hex: string;
};

export type ProductDetailsSuite = {
  id: string;
  title: string;
  description: string;
  priceLabel: string;
};

export const productDetailsFixture = {
  slug: "sony-wh-1000xm5",
  title: "WH-1000XM5 Wireless Noise Cancelling",
  shortName: "Sony WH-1000XM5",
  curatedPieceNo: "BD-9042",
  brandLine: "Sony Maison • Flagship Acoustics",
  stockBadge: "Dhaka Express Stock",
  tagline:
    '"Industry-redefining acoustic architecture crafted for absolute sensory tranquility in motion."',
  rating: 4.8,
  reviewCountLabel: "248 Discerning Reviews",
  satisfaction: "99.2% Satisfaction",
  price: 39900,
  compareAt: 44900,
  savingsLabel: "11% SAVINGS (৳5,000)",
  deliveryHintPrefix: "Order within",
  deliveryHintStrong: "2 hrs 14 mins",
  deliveryHintSuffix: "for White-Glove Evening Delivery in Dhaka",
  vaultStatus: "Official Sony BD Distribution Authority • Gulshan Vault Stock Ready",
  breadcrumbs: [
    { label: "Atelier Selection", href: "/shop" },
    { label: "Audio Innovations", href: "/categories/electronics" },
    { label: "Over-Ear Acoustic Architecture", href: "/categories/electronics" },
    { label: "Sony WH-1000XM5", href: null },
  ],
  gallery: [
    {
      id: "01",
      label: "Front 3/4 Sculptural",
      imageUrl: m.gallery01,
      imageAlt:
        "High-end sculptural studio product photo of Sony WH-1000XM5 wireless headphones in platinum silver",
      kind: "image" as const,
    },
    {
      id: "02",
      label: "Driver Silhouette",
      imageUrl: m.gallery02,
      imageAlt: "Macro architectural photography of the 30mm precision carbon fiber headphone acoustic chamber",
      kind: "image" as const,
    },
    {
      id: "03",
      label: "Leather Macro",
      imageUrl: m.gallery03,
      imageAlt: "Ultra-close macro texture shot of the soft-fit synthetic vegan leather headband",
      kind: "image" as const,
    },
    {
      id: "04",
      label: "Dhaka Atelier Lifestyle",
      imageUrl: m.gallery04,
      imageAlt: "Editorial lifestyle photography wearing silver headphones in a sunlit Dhaka interior",
      kind: "image" as const,
    },
    {
      id: "05",
      label: "Acoustic Core",
      imageUrl: m.gallery05,
      imageAlt: "Exploded diagram aesthetic of Sony integrated processor V1 and QN1",
      kind: "image" as const,
    },
    {
      id: "06",
      label: "4K Reel",
      imageUrl: m.filmStill,
      imageAlt: "4K product reel still",
      kind: "reel" as const,
    },
  ] satisfies ProductDetailsGalleryItem[],
  stageImageUrl: m.galleryMain,
  stageImageAlt:
    "Cinematic gallery portrait of Sony WH-1000XM5 wireless noise cancelling headphones in sculpted platinum silver",
  colors: [
    { id: "silver", name: "Platinum Silver (Matte)", hex: "#E5E3DD" },
    { id: "charcoal", name: "Matte Charcoal Black", hex: "#202022" },
    { id: "marine", name: "Midnight Marine Blue", hex: "#1B2536" },
  ] satisfies ProductDetailsColor[],
  suites: [
    {
      id: "studio",
      title: "Standard Studio Pack",
      description: "Foldable case, audio jack & USB-C",
      priceLabel: "Included",
    },
    {
      id: "executive",
      title: "Executive Travel Suite",
      description: "Saffiano leather pouch + flight kit",
      priceLabel: "+ ৳4,200",
    },
  ] satisfies ProductDetailsSuite[],
  trustMini: [
    { icon: "verified_user", label: "2-Yr Official Warranty" },
    { icon: "lock_reset", label: "Domestic Escrow" },
    { icon: "sync_alt", label: "14-Day Exchange" },
    { icon: "sell", label: "Code: LUMIEREAUDIO", accent: "secondary" as const },
  ],
  essence: {
    eyebrow: "Designed For The Way You Live",
    title: "An Invitation to Hear More.",
    lead: "Thoughtfully engineered sound, exceptional comfort, and a quieter world whenever you need it. Reimagined for the vibrant, humid urban rhythms of Dhaka to quiet sanctuary spaces at dusk.",
    body: "Every contour of the WH-1000XM5 has been shaved down to its purest, seamless essence. With stepped-less slider arms, silent swivel joints, and an acoustic seal tailored specifically to cancel high-frequency human vocal murmur alongside dense urban transit drones.",
    stats: [
      { value: "30 hrs", label: "Playtime with ANC" },
      { value: "250 g", label: "Ultra-Light Chassis" },
      { value: "3 min", label: "Quick Charge = 3h" },
    ],
    imageUrl: m.essenceEditorial,
    imageAlt: "Editorial photograph of an audio producer listening with Sony WH-1000XM5",
    quote: '"The silence is immediate, velvety, and completely effortless."',
    quoteBy: "Dhaka Sound Design Guild Review",
  },
  features: {
    eyebrow: "Artisanal Engineering",
    title: "Every Detail Has a Purpose.",
    primary: {
      badge: "Acoustic Telemetry Engine",
      title: "Dual QN1 & V1 Flagship Silicon Cores.",
      body: "Eight calibrated beamforming microphones process external ambient chaos simultaneously, creating real-time anti-phase isolation that eliminates 98.4% of urban frequencies.",
      chips: [
        { icon: "graphic_eq", label: "Auto NC Optimizer (Barometric Sensor)" },
        { icon: "record_voice_over", label: "Precise Voice Pickup (AI DNN)" },
      ],
      imageUrl: m.featureProcessor,
      imageAlt: "Macro rendering of dual processors on headphone acoustic motherboard",
    },
    secondary: [
      {
        icon: "surround_sound",
        iconTone: "primary" as const,
        title: "30mm Carbon Fiber Drivers",
        body: "Engineered with high-rigidity carbon dome geometry for crystalline female vocals and tight, undistorted subterranean bass.",
        footer: "Hi-Res Audio Wireless • LDAC Certified",
        footerTone: "primary" as const,
      },
      {
        icon: "airline_seat_recline_extra",
        iconTone: "secondary" as const,
        title: "250g Tropical Ergonomics",
        body: "Supple synthetic soft-fit leather breathes seamlessly under high humidity, minimizing temple pressure during marathon sessions.",
        footer: "Continuous Zero-Pinch Architecture",
        footerTone: "secondary" as const,
      },
    ],
  },
  film: {
    eyebrow: "The Audiophile Showcase",
    title: "See It In Action.",
    tags: ["02:14 Run", "4K Ultra HD", "Dolby Atmos Acoustic Demo"],
    imageUrl: m.filmStill,
    imageAlt: "Cinematic still from 4K product trailer of Sony WH-1000XM5",
    waveformLabel: "Master Studio Audio Output 96kHz / 24-bit",
  },
  ai: {
    eyebrow: "ShopMind AI Synthesis",
    title: "Good Taste. Better Decisions.",
    description:
      "Your personal luxury shopping intelligence, calibrated with authentic local context across Bangladesh.",
    prompts: [
      '"Is this suitable for Dhaka rickshaw & street noise?"',
      '"Compare with Bose QuietComfort Ultra for flights"',
      '"Spectacle wearer comfort analysis over 4 hours"',
    ],
    advisorTitle: "ShopMind Acoustic Advisor",
    advisorSubtitle: "Real-time localized analysis",
    confidence: "99.4% Confidence",
    answer:
      '"For Dhaka urban transit (Gulshan Avenue & Airport road commutes), the WH-1000XM5 excels dramatically over previous generations. The 8-microphone array cancels low-frequency generator hums and three-wheeler acceleration at an acoustic telemetry score of 97.4% continuous attenuation."',
    metrics: [
      { value: "97.4%", label: "Engine Hum Isolation", tone: "primary" as const },
      { value: "94.8%", label: "Vocal Crowd Suppression", tone: "secondary" as const },
      { value: "99.1%", label: "Call Wind Resistance", tone: "emerald" as const },
    ],
    dacNote: "Optimal paired DAC: AudioQuest DragonFly",
    cta: "Add Recommended Setup to Bag",
  },
  specs: {
    eyebrow: "Exacting Standards",
    title: "Details, Considered.",
    groups: [
      {
        heading: "Acoustic & Battery Architecture",
        rows: [
          { dt: "Driver Geometry", dd: "30mm Carbon Fiber Composite Dome" },
          { dt: "Frequency Response", dd: "4 Hz – 40,000 Hz (JEITA Standard)" },
          { dt: "Continuous Playtime", dd: "Max 30 hrs (ANC ON) / 40 hrs (ANC OFF)" },
          { dt: "Rapid Energy Top-up", dd: "3 min PD USB-C provides 3.0 full hours" },
        ],
      },
      {
        heading: "Connectivity & Codec Suite",
        rows: [
          { dt: "Bluetooth Specification", dd: "Version 5.2 (Class 1 Transmission)" },
          { dt: "Audio Codec Support", dd: "LDAC (990kbps), AAC, SBC" },
          { dt: "Multipoint Pairing", dd: "Seamless Dual-Device Auto-Handoff" },
        ],
      },
      {
        heading: "Materials & Physicality",
        rows: [
          { dt: "Net Product Weight", dd: "250 grams (8.82 oz)" },
          { dt: "Earpad Cushions", dd: "High-Recovery Soft-Fit Synthetic Leather" },
          { dt: "Headband Mechanism", dd: "Stepless Friction Slider with Silent Swivel" },
        ],
      },
      {
        heading: "Atelier Box Inclusions",
        rows: [
          { dt: "Protective Architecture", dd: "Collapsible Magnetic Clamshell Case" },
          { dt: "Cables Included", dd: "Gold-plated 3.5mm (1.2m) + Type-C Braided" },
          { dt: "Documentation", dd: "Sony Bangladesh Warranty Card & Serial Seal" },
        ],
      },
    ],
  },
  compare: {
    eyebrow: "Unbiased Comparative Analysis",
    title: "Find the One That Fits.",
    metrics: [
      "Local Pricing (BDT)",
      "Chassis Weight",
      "Battery Run (ANC ON)",
      "Voice Clarity in Traffic",
      "Hi-Res Codec Support",
      "AI Curator Verdict",
    ],
    columns: [
      {
        winner: true,
        name: "Sony WH-1000XM5",
        imageUrl: m.compareSony,
        imageAlt: "Sony WH-1000XM5 over-ear studio headphones in platinum silver cutout",
        cells: [
          { text: "৳39,900", className: "font-bold text-on-surface" },
          { text: "250g (Lightest)", className: "font-semibold text-emerald-700" },
          { text: "30 Hours", className: "" },
          { text: "9.8 / 10", className: "font-semibold text-emerald-700" },
          { text: "LDAC + AAC + SBC", className: "" },
          {
            text: "Unrivaled Dhaka traffic suppression & long-wear comfort.",
            className: "font-body-md text-body-md text-primary font-semibold",
          },
        ],
      },
      {
        winner: false,
        name: "Bose QC Ultra",
        imageUrl: m.compareBose,
        imageAlt: "Bose QuietComfort Ultra wireless headphones in black matte cutout",
        cells: [
          { text: "৳47,500", className: "font-bold text-on-surface" },
          { text: "253g", className: "text-on-surface-variant" },
          { text: "24 Hours", className: "" },
          { text: "9.1 / 10", className: "text-on-surface-variant" },
          { text: "aptX Adaptive + AAC", className: "" },
          {
            text: "Excellent clamping seal; spatial audio causes higher battery drain.",
            className: "font-body-md text-body-md text-on-surface-variant",
          },
        ],
      },
      {
        winner: false,
        name: "Apple AirPods Max",
        imageUrl: m.compareApple,
        imageAlt: "Apple AirPods Max over ear headphones in space gray cutout",
        cells: [
          { text: "৳68,900", className: "font-bold text-on-surface" },
          { text: "384.8g (Heavy)", className: "text-error font-medium" },
          { text: "20 Hours", className: "" },
          { text: "9.4 / 10", className: "text-on-surface-variant" },
          { text: "AAC Only (No Hi-Res)", className: "" },
          {
            text: "Exquisite aluminum build; noticeably heavy during humid Dhaka walks.",
            className: "font-body-md text-body-md text-on-surface-variant",
          },
        ],
      },
    ],
  },
  reviews: {
    eyebrow: "Patron Dispatches",
    title: "Real Experiences. Real Perspective.",
    score: "4.8",
    basedOn: "Based on 248 Verified Dhaka & Diaspora Patrons",
    distribution: [
      { label: "5 Star", pct: 86 },
      { label: "4 Star", pct: 10 },
      { label: "3 Star", pct: 3 },
      { label: "2 Star", pct: 1 },
    ],
    synthesis:
      "Consensus highlights transcendent ANC in bustling Dhaka traffic, all-day call fidelity over Teams/Zoom, and zero fatigue for spectacle wearers. The only common critique is non-folding earcups requiring a slightly larger case footprint.",
    items: [
      {
        name: "Tanvir Chowdhury",
        meta: "Gulshan 2, Dhaka • Verified Audiophile Patron",
        stars: 5,
        body: '"The white-glove same-day delivery arrived at my Gulshan atelier within 3 hours. The noise cancelling is almost supernatural—stepping out into Kemal Ataturk Avenue traffic and flipping ANC on is like stepping into an empty recording studio. Superb finish."',
        variant: "Platinum Silver",
        when: "Purchased 2 weeks ago",
      },
      {
        name: "Dr. Samira Huq",
        meta: "Dhanmondi, Dhaka • Verified Medical Researcher",
        stars: 5,
        body: '"I wear heavy acetate spectacles and was worried about clamping fatigue. After an 8-hour tele-symposium yesterday, absolutely zero soreness on my ears. The leatherette material breathes remarkably well even when humidity rises."',
        variant: "Charcoal Black",
        when: "Purchased 1 month ago",
      },
    ],
  },
  bundle: {
    eyebrow: "The Complete Studio Suite",
    title: "Thoughtfully Paired.",
    items: [
      {
        title: "Sony WH-1000XM5",
        priceLabel: "৳39,900",
        imageUrl: m.bundleSony,
        imageAlt: "Sony WH-1000XM5 headphones thumbnail",
      },
      {
        title: "Master & Dynamic Walnut Stand",
        priceLabel: "৳4,500",
        imageUrl: m.bundleStand,
        imageAlt: "Luxury solid dark walnut wood headphone stand thumbnail",
      },
      {
        title: "AudioQuest DragonFly Black DAC",
        priceLabel: "৳11,200",
        imageUrl: m.bundleDac,
        imageAlt: "AudioQuest DragonFly Black USB DAC thumbnail",
      },
    ],
    total: "৳52,100",
    compareAt: "৳55,600",
    savings: "Bundle Savings: ৳3,500",
    cta: "Add All 3 to Bag",
  },
  related: {
    eyebrow: "Atelier Counterparts",
    title: "Objects of Interest.",
    cta: "Explore Over-Ear Gallery",
    items: [
      {
        brand: "Bang & Olufsen",
        title: "Beosound A1 2nd Gen",
        priceLabel: "৳34,500",
        badge: "Danish Craft",
        badgeTone: "inverse" as const,
        imageUrl: m.relatedBeo,
        imageAlt: "Bang and Olufsen Beosound A1 2nd Gen speaker",
        href: "/products/bo-beosound-a1-gen-2",
      },
      {
        brand: "Sennheiser",
        title: "Momentum 4 Wireless",
        priceLabel: "৳42,000",
        badge: "60h Battery",
        badgeTone: "primary" as const,
        imageUrl: m.relatedSennheiser,
        imageAlt: "Sennheiser Momentum 4 wireless headphones",
        href: "/shop",
      },
      {
        brand: "Marshall",
        title: "Stanmore III Bluetooth",
        priceLabel: "৳49,500",
        badge: "Living Icon",
        badgeTone: "secondary" as const,
        imageUrl: m.relatedMarshall,
        imageAlt: "Marshall Stanmore III bluetooth home speaker",
        href: "/shop",
      },
      {
        brand: "Sony Maison",
        title: "WF-1000XM5 Wireless",
        priceLabel: "৳31,900",
        badge: "In-Ear Flagship",
        badgeTone: "inverse" as const,
        imageUrl: m.relatedWfXm5,
        imageAlt: "Sony WF-1000XM5 wireless earbuds",
        href: "/shop",
      },
    ],
  },
  trustStrip: [
    {
      icon: "verified",
      title: "100% Genuine Atelier Stock",
      subtitle: "Direct Sony importer seal",
    },
    {
      icon: "electric_moped",
      title: "White-Glove Dhaka Courier",
      subtitle: "Same day discreet delivery",
    },
    {
      icon: "security",
      title: "Protected Escrow Settlement",
      subtitle: "bKash, Nagad & Amex secure",
    },
    {
      icon: "support_agent",
      title: "VIP Concierge Helpline",
      subtitle: "Gulshan atelier audio masters",
    },
  ],
};

export type ProductDetailsFixture = typeof productDetailsFixture;
