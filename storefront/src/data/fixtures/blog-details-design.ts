/**
 * Design/Blog Details.html — merchandising fixture for Design parity.
 */
import { blogDetailsDesignMedia as m } from "./blog-details-design-media";

export const blogDetailsDesignFixture = {
  slug: "the-art-of-a-better-workspace",
  breadcrumb: [
    { label: "Home", href: "/" as string | null },
    { label: "Journal", href: "/journal" as string | null },
    { label: "Technology & Acoustics", href: "/journal" as string | null },
    { label: "The Art of a Better Workspace", href: null },
  ],
  reviewBadge: "Lumière Bengal Review · Vol. IX",
  category: "Acoustic Engineering & Architectural Living",
  monograph: "Monograph № 42",
  title:
    "The Art of a Better Workspace: Crafting Quietude in Dhaka's Dynamic Rhythm",
  intro:
    "How bespoke acoustic dampening, tactile solid Chittagong teak, and precision ANC engineering coalesce into an uncompromising sanctuary of deep focus amid Gulshan's vibrant avenues.",
  provenanceLabel: "Provenance Benchmark",
  provenanceValue: "Atelier Lab Tested · 88.4 dB Attenuation",
  nbrBadge: "NBR Tier 1 Archival Review",
  author: {
    name: "Tanvir Ahsan",
    role: "Director of Architecture & Acoustic Engineering, ShopMind Atelier",
    thumbUrl: m.authorThumb,
    thumbAlt: "Portrait of Tanvir Ahsan",
    date: "14 February 2026",
    read: "8 min read",
    verified: "Verified Methodology",
    bioImageUrl: m.authorBio,
    bioImageAlt: "Tanvir Ahsan examining acoustic blueprints",
    credentials: "B.Arch (BUET), M.Sc Architectural Acoustics (Bartlett, UCL)",
    bio: "Tanvir directs the Spatial Experience and Acoustic Testing Wing at ShopMind Atelier. Over the past twelve years, he has engineered bespoke listening environments and studio residences in Gulshan, Baridhara Diplomatic Enclave, and Singapore.",
    links: ["14 Published Essays", "Archival Portfolio", "Consult Atelier Concierge"],
  },
  hero: {
    imageUrl: m.hero,
    imageAlt: "Dhaka penthouse workspace with teak desk and Sony headphones",
    caption:
      "Fig 1.1 — The South-Facing Studio, Gulshan North Avenue. Architecture by Tanvir Ahsan & Partners. Acoustic dampening panels constructed with hand-combed Sirajganj jute fiber.",
    lat: "LAT 23.7925° N",
    long: "LONG 90.4078° E",
  },
  toc: [
    { id: "section-1", n: "01", label: "The Architecture of Quiet" },
    { id: "section-2", n: "02", label: "Acoustic Attenuation in Metros" },
    { id: "section-3", n: "03", label: "Natural Materials & Resonance" },
    { id: "section-4", n: "04", label: "Commute-to-Desk Continuum" },
    { id: "section-5", n: "05", label: "Curated Ergonomic Artifacts" },
    { id: "section-6", n: "06", label: "Buying Advice & Verdict" },
  ],
  atelierStandard:
    "Every artifact featured has undergone 140+ hours of acoustic bench testing at our Gulshan-2 Soundstage.",
  nbrCode: "BD-8471.60",
  quote:
    "True quietude is not the sterile absence of sound, but the deliberate curation of what is allowed to enter.",
  quoteAttr: "Tanvir Ahsan",
  quoteRole: "Director of Architecture & Acoustic Engineering",
  attenuation: [
    { label: "Sub-Bass 120Hz", value: "-38.2 dB" },
    { label: "Rain Impact", value: "-39.6 dB" },
    { label: "Office Murmur", value: "-32.4 dB" },
    { label: "High Clatter", value: "-41.1 dB" },
  ],
  ergonomics: [
    {
      n: "01.",
      title: "Sightline Horizon",
      body: "Primary monitor top edge positioned exactly 1.5 inches below eye horizon to reduce cervical tension.",
      meta: "Target: 15° Angle",
    },
    {
      n: "02.",
      title: "Tactile Proximity",
      body: "Solid American walnut stand located on non-dominant side, keeping headphone pickup movement natural.",
      meta: "Reach: < 45cm",
    },
    {
      n: "03.",
      title: "Thermal Neutrality",
      body: "Sub-tropical ambient room temp set at 23.5°C with 55% RH prevents driver moisture buildup.",
      meta: "Range: 22–24°C",
    },
  ],
  merits: [
    "World-class low frequency cancellation in high humidity",
    "Ultra-lightweight 250g chassis prevents crown pressure",
    "LDAC lossless codec compatible with Apple & Android",
  ],
  considerations: [
    "Non-folding headband demands bespoke desk perch",
    "Solid teak desk requires bi-annual beeswax reconditioning",
  ],
  inventory: {
    title: "Gulshan-2 Hub Inventory",
    blurb: "3 units ready for 3-Hour White-Glove Courier",
  },
  shoppable: [
    {
      imageUrl: m.shopSony,
      imageAlt: "Sony WH-1000XM5 platinum silver",
      badge: "Curated",
      match: "98% Match",
      brand: "Sony Japan",
      stock: "In Stock · Gulshan",
      title: "Sony WH-1000XM5 Studio Wireless",
      meta: "Platinum Silver · Serialized Authenticity · 2-Year BD Warranty",
      price: "৳39,900",
      priceLabel: "Patron Price",
      cta: "Add to Bag" as const,
      primary: true,
      aspect: "square" as const,
    },
    {
      imageUrl: m.shopLamp,
      imageAlt: "Fluted ceramic lamp",
      badge: "Artisanal Living",
      match: null as string | null,
      brand: "Studio Dhaka",
      stock: "Mirpur Red Clay",
      title: "Living Form Fluted Ceramic Lamp",
      meta: "2700K Integrated LED · Solid Alluvial Clay",
      price: "৳3,200",
      priceLabel: null as string | null,
      cta: "Quick View" as const,
      primary: false,
      aspect: "wide" as const,
    },
    {
      imageUrl: m.shopPerch,
      imageAlt: "American walnut headphone perch",
      badge: "Desk Craft",
      match: null as string | null,
      brand: "Studio Neat",
      stock: "Organic Beeswax",
      title: "Solid American Walnut Perch",
      meta: "Weighted Solid Brass Core · Hand-Rubbed Finish",
      price: "৳4,200",
      priceLabel: null as string | null,
      cta: "Add to Bag" as const,
      primary: false,
      aspect: "wide" as const,
    },
  ],
  bundle: {
    title: "The Quiet Desk Suite",
    blurb:
      "Sony WH-1000XM5 + Solid Walnut Perch calibrated for desk preservation and immediate accessibility.",
    price: "৳43,500",
    compare: "৳44,300",
    save: "Save ৳800",
  },
  shelf: [
    {
      imageUrl: m.shelfSony,
      imageAlt: "Sony WH-1000XM5 on plinth",
      chip: "ANC 30hr Playback",
      category: "Acoustics",
      title: "Sony WH-1000XM5",
      blurb: "Dual-chip QN1 processor, 8 mics, LDAC Hi-Res Audio.",
      price: "৳39,900",
    },
    {
      imageUrl: m.shelfLamp,
      imageAlt: "Fluted terracotta lamp",
      chip: "Local Craft",
      category: "Atmosphere",
      title: "Fluted Terracotta Lamp",
      blurb: "Mirpur red alluvial clay with integrated warm 2700K phosphor array.",
      price: "৳3,200",
    },
    {
      imageUrl: m.shelfPerch,
      imageAlt: "American walnut perch",
      chip: "Solid Hardwood",
      category: "Furniture",
      title: "American Walnut Perch",
      blurb: "Organic beeswax buffed, solid brass counter-weighted base.",
      price: "৳4,200",
    },
    {
      imageUrl: m.shelfJute,
      imageAlt: "Jute acoustic baffle",
      chip: "Bespoke Guild",
      category: "Architecture",
      title: "Jute Acoustic Baffle (Set)",
      blurb: "Sirajganj golden fiber panels engineered for standing wave mitigation.",
      price: "৳12,500",
    },
  ],
  related: [
    {
      imageUrl: m.relatedMonsoon,
      imageAlt: "Monsoon window with reel-to-reel",
      tag: "Sound Systems",
      meta: "6 min read · 08 Feb 2026",
      title: "Lossless in the Monsoon: Preserving Micro-Dynamics in 80%+ RH",
      blurb:
        "Investigating transducer diaphragm elasticity and humidity mitigation across high-end electrostatic and planar drivers.",
    },
    {
      imageUrl: m.relatedJamdani,
      imageAlt: "Tangail Jamdani loom",
      tag: "Heritage Weave",
      meta: "11 min read · 29 Jan 2026",
      title: "The Mathematics of Jamdani: Algorithmic Geometry in Dhaka Muslin",
      blurb:
        "How traditional South Asian master weavers anticipate generative parametric design principles through hand-spun warp counts.",
    },
    {
      imageUrl: m.relatedKeyboard,
      imageAlt: "Custom mechanical keyboard",
      tag: "Tactile Computing",
      meta: "7 min read · 19 Jan 2026",
      title: "Mechanical Keyboards for the Modern Executive: Sound Profiles & Brass Masses",
      blurb:
        "Acoustic switches compared: why the deep marble 'thock' of lubed linear stems enhances meditative writing velocity.",
    },
  ],
  trust: [
    {
      icon: "local_shipping",
      title: "VIP White-Glove",
      blurb: "3-Hour Dhaka Hand Delivery",
    },
    {
      icon: "verified",
      title: "NBR Authenticity",
      blurb: "Serialized Archival Guarantee",
    },
    {
      icon: "history_edu",
      title: "Artisanal Guilds",
      blurb: "Direct Bengal Heritage Support",
    },
    {
      icon: "support_agent",
      title: "Atelier Concierge",
      blurb: "Gulshan-2 Studio Consultations",
    },
  ],
  splitImages: {
    teakUrl: m.splitTeak,
    teakAlt: "Chittagong teak tabletop grain",
    headphonesUrl: m.splitHeadphones,
    headphonesAlt: "Sony headphones on walnut perch beside lamp",
  },
} as const;

export type BlogDetailsDesignFixture = typeof blogDetailsDesignFixture;
