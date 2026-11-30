import { brandsDesignMedia as m } from "@/data/fixtures/brands-design-media";

export const brandsAlphabet = [
  "A",
  "B",
  "C",
  "D",
  "E",
  "F",
  "G",
  "H",
  "I",
  "J",
  "K",
  "L",
  "M",
  "N",
  "O",
  "P",
  "Q",
  "R",
  "S",
  "T",
  "U",
  "V",
  "W",
  "X",
  "Y",
  "Z",
] as const;

export const brandsAvailableLetters = ["A", "B", "K", "L", "S", "T"] as const;

export const brandsCategoryPills = [
  { id: "all", label: "All (48)", active: true },
  { id: "audio", label: "Audio & Electronics (12)", active: false },
  { id: "living", label: "Artisanal Living & Decor (10)", active: false },
  { id: "leather", label: "Fine Leather & Bags (8)", active: false },
  { id: "handlooms", label: "Heritage Handlooms (11)", active: false },
  { id: "fragrance", label: "Fine Fragrance & Beauty (7)", active: false },
] as const;

export const brandsDirectorySections = [
  {
    letter: "A",
    countLabel: "3 Ateliers",
    active: false,
    cols: "lg:grid-cols-3" as const,
    brands: [
      {
        name: "Apple Maison",
        location: "Cupertino, US",
        category: "Computing & Wearables",
        categoryTone: "primary" as const,
        blurb:
          "Certified premium devices, studio displays, and bespoke handcrafted leather folios.",
        pieces: "14 Curated Pieces",
        flagship: false,
      },
      {
        name: "Audio-Technica",
        location: "Tokyo, JP",
        category: "Studio Acoustic Monitoring",
        categoryTone: "primary" as const,
        blurb:
          "Critically acclaimed open-back and studio monitor headphones with balanced sonic response.",
        pieces: "8 Curated Pieces",
        flagship: false,
      },
      {
        name: "Aarong Atelier",
        location: "Dhaka, BD",
        category: "Fine Handwoven Silk",
        categoryTone: "secondary" as const,
        blurb:
          "High-end bespoke artisanal heritage couture, Nakshi Kantha tapestries, and Endi silk coats.",
        pieces: "24 Curated Pieces",
        flagship: false,
      },
    ],
  },
  {
    letter: "B",
    countLabel: "3 Ateliers",
    active: false,
    cols: "lg:grid-cols-3" as const,
    brands: [
      {
        name: "Bang & Olufsen",
        location: "Struer, DK",
        category: "Danish High-Fidelity Audio",
        categoryTone: "primary" as const,
        blurb:
          "Pioneering acoustic craftsmanship since 1925 with distinctive anodized aluminium forms.",
        pieces: "9 Curated Pieces",
        flagship: false,
      },
      {
        name: "Bowers & Wilkins",
        location: "Worthing, UK",
        category: "Master British Acoustics",
        categoryTone: "primary" as const,
        blurb:
          "Abbey Road standard reference monitors and Px8 carbon-cone audiophile noise-cancelling headphones.",
        pieces: "6 Curated Pieces",
        flagship: false,
      },
      {
        name: "Bose Atelier",
        location: "Framingham, US",
        category: "Acoustic Isolation Benchmark",
        categoryTone: "primary" as const,
        blurb:
          "QuietComfort Ultra spatial audio series engineered for peaceful transatlantic and commuter transit.",
        pieces: "7 Curated Pieces",
        flagship: false,
      },
    ],
  },
  {
    letter: "K·L",
    letters: ["K", "L"] as const,
    countLabel: "3 Ateliers",
    active: false,
    cols: "lg:grid-cols-3" as const,
    brands: [
      {
        name: "Keychron Studio",
        location: "Hong Kong",
        category: "CNC Mechanical Peripherals",
        categoryTone: "primary" as const,
        blurb:
          "Solid billet aluminium custom keyboards with acoustic sound damping gaskets and hot-swappable switches.",
        pieces: "11 Curated Pieces",
        flagship: false,
      },
      {
        name: "Leica Camera",
        location: "Wetzlar, DE",
        category: "Precision German Optics",
        categoryTone: "primary" as const,
        blurb:
          "Legendary manual rangefinder cameras and handcrafted glass optics representing photographic purism.",
        pieces: "4 Rare Pieces",
        flagship: false,
      },
      {
        name: "Lumière Botanical",
        location: "Sylhet, BD",
        category: "Pure Honey & Beeswax Aromatics",
        categoryTone: "secondary" as const,
        blurb:
          "Artisanal hand-poured beeswax candles infused with Assam tea blossom and wild Sylheti forest agarwood.",
        pieces: "16 Curated Pieces",
        flagship: false,
      },
    ],
  },
  {
    letter: "S",
    countLabel: "4 Ateliers",
    active: true,
    cols: "lg:grid-cols-4" as const,
    brands: [
      {
        name: "Sony",
        location: "Tokyo, JP",
        category: "Active Flagship Partner",
        categoryTone: "primary" as const,
        blurb:
          "Noise-cancelling flagships, pro cinema monitors, and Walkman hi-fi audio DACs.",
        pieces: "29 Pieces",
        flagship: true,
      },
      {
        name: "Sennheiser",
        location: "Wedemark, DE",
        category: "Audiophile Transducers",
        categoryTone: "primary" as const,
        blurb:
          "Precision German engineered dynamic drivers and open-ear reference listening sets.",
        pieces: "8 Pieces",
        flagship: false,
      },
      {
        name: "Shure Aonic",
        location: "Niles, US",
        category: "Stage & Studio Audio",
        categoryTone: "primary" as const,
        blurb:
          "Multi-driver balanced armature in-ear monitors used by global vocalists and audio engineers.",
        pieces: "5 Pieces",
        flagship: false,
      },
      {
        name: "Studio Dhaka",
        location: "Dhaka, BD",
        category: "Tactile Homeware & Pottery",
        categoryTone: "secondary" as const,
        blurb:
          "Brutalist terracotta, raw slip stoneware, and modern Bengal architectural living artifacts.",
        pieces: "18 Pieces",
        flagship: false,
      },
    ],
  },
  {
    letter: "T",
    countLabel: "1 Atelier",
    active: false,
    cols: "lg:grid-cols-3" as const,
    brands: [
      {
        name: "Tannery 1952",
        location: "Savar, BD",
        category: "Vegetable Tanned Leathercraft",
        categoryTone: "secondary" as const,
        blurb:
          "Heirloom vegetable-tanned full-grain leather luggage, executive portfolios, and bespoke desk mats.",
        pieces: "12 Curated Pieces",
        flagship: false,
      },
    ],
  },
] as const;

export const brandsStories = [
  {
    image: m.storyDesk,
    alt: "Modern high end dark teakwood executive desk setup featuring Sony silver noise cancelling headphones resting on a minimalist ceramic stand next to a custom mechanical keyboard and warm ambient pottery light.",
    edit: "Triptych Edit No. 01",
    title: "The Architectural Acoustic Desk",
    items: [
      { brand: "Sony", product: "WH-1000XM5 Silver Edition", tone: "primary" as const },
      { brand: "Keychron Studio", product: "Q1 Pro Wireless Billet Custom", tone: "primary" as const },
      { brand: "Studio Dhaka Living", product: "Fluted Matte Ceramic Desk Lamp", tone: "secondary" as const },
    ],
    price: "৳92,400",
  },
  {
    image: m.storyTransit,
    alt: "Luxurious travel flatlay with rich vegetable tanned saddle brown leather travel daypack, vintage style Leica compact camera, and sleek brushed aluminium portable cylinder speaker on textured canvas.",
    edit: "Triptych Edit No. 02",
    title: "The Gulshan Diplomatic Transit Edit",
    items: [
      { brand: "Tannery 1952", product: "Artisan Leather Daypack", tone: "secondary" as const },
      { brand: "Leica", product: "D-Lux 7 Street Edition", tone: "primary" as const },
      { brand: "Bang & Olufsen", product: "Beosound Explore Sound Column", tone: "primary" as const },
    ],
    price: "৳265,000",
  },
  {
    image: m.storySylhet,
    alt: "Peaceful evening scene in Sylhet tea garden verandah with an amber glass candle flickering with pure beeswax flame beside a draped handwoven sheer indigo silk scarf and brass tea cup.",
    edit: "Triptych Edit No. 03",
    title: "Evening Serenity in Sylhet",
    items: [
      { brand: "Lumière Botanical", product: "Forest Beeswax Candle (300g)", tone: "secondary" as const },
      { brand: "Bengal Master Weavers", product: "Indigo Mulberry Silk Stole", tone: "secondary" as const },
      { brand: "Bowers & Wilkins", product: "Formation Audio Streamer", tone: "primary" as const },
    ],
    price: "৳68,500",
  },
] as const;

export const brandsAiChips = [
  "Best audiophile brands with BD warranty",
  "Artisanal leathercraft made in Bangladesh",
  "Nordic minimalist living ateliers",
  "Heritage handwoven silks",
] as const;

export const brandsTrustPillars = [
  {
    icon: "workspace_premium",
    title: "Direct Provenance",
    body: "100% genuine atelier imports & local Bengal guild partnerships with serial verifications.",
  },
  {
    icon: "shield_with_heart",
    title: "Bangladesh Warranty",
    body: "Official warranty handling and servicing desks in Gulshan and Chittagong GEC circle.",
  },
  {
    icon: "electric_bolt",
    title: "VIP Handover",
    body: "Same-day white-glove delivery across Gulshan, Banani, Baridhara, and Dhanmondi.",
  },
  {
    icon: "published_with_changes",
    title: "Doorstep Inspection",
    body: "Complimentary 14-day touch, try, and exchange guarantee at your residence.",
  },
] as const;

export const brandsDesignPage = {
  media: m,
  hero: {
    badge: "The Brand Edit · Autonomous Curation",
    title: "Discover the Names Behind the Things You Love.",
    body: "Explore a considered collection of international and heritage ateliers, from precision acoustic engineering to handcrafted Bengal textiles.",
    stats: [
      { value: "48", label: "Curated Ateliers", tone: "default" as const },
      { value: "6", label: "Global Hubs", tone: "default" as const },
      { value: "100%", label: "Direct Provenance", tone: "primary" as const },
    ],
    cta: "Explore Featured Ateliers",
    collage: {
      main: {
        src: m.heroMain,
        alt: "Editorial close up of matte black luxury noise-cancelling headphones resting on folded champagne gold artisanal mulberry handwoven silk fabric, bathed in warm amber dusk sunlight with architectural shadows.",
        eyebrow: "Acoustic Mastery",
        title: "Tokyo & Sonargaon Dialogue",
      },
      leather: {
        src: m.heroLeather,
        alt: "Handcrafted deep chestnut full-grain leather weekender duffle bag and leather watch strap on rough stone pedestal, minimalist luxury editorial lighting with soft ivory reflections.",
        badge: "Leather Craft",
      },
      ceramic: {
        src: m.heroCeramic,
        alt: "Sculptural textured raw clay ceramic table lamp and handcrafted stoneware vessel against an ivory limewash textured wall, warm golden hour minimalist interior styling.",
        badge: "Studio Living",
      },
      floating: {
        title: "Direct Guild Verified",
        body: "Authenticity seals signed by guild masters",
      },
    },
  },
  spotlight: {
    eyebrow: "The Spotlight",
    title: "Ateliers of Exceptional Distinction.",
    body: "Deeply vetted partnerships bringing certified lineage, exclusive atelier editions, and dedicated concierge servicing to Bangladesh.",
    sony: {
      image: m.spotSony,
      alt: "Editorial studio display of Sony WH-1000XM5 wireless noise cancelling headphones in silver paired with the Sony Walkman gold edition copper chassis, set upon dark matte granite with soft dramatic side highlights.",
      badge: "Official Flagship Partner",
      location: "Gulshan VIP Audition Suite",
      name: "SONY",
      meta: "Tokyo, JP · 1946",
      tagline: "Mastery in Acoustic Architecture & Sensory Fidelity",
      blurb:
        "From flagship 360 Reality Audio transducers to high-resolution Walkman digital players. Accompanied by official Bangladesh direct warranty and private listening appointments in Gulshan 2.",
      pieces: "29 Curated Offerings",
      cta: "Enter Sony Flagship Storefront",
    },
    bangOlufsen: {
      image: m.spotBO,
      alt: "Bang and Olufsen Beosound Explore portable speaker in brushed aluminium natural silver finish set outdoors on wet river stones with mist and Scandinavian atmosphere.",
      place: "Struer, DK",
      name: "Bang & Olufsen",
      est: "EST. 1925",
      tagline: "Sculptural Sound Crafted in Denmark",
      blurb:
        "Timeless acoustic sculptures constructed with micro-machined anodised pearl-blasted aluminium and rich lambskin.",
      pieces: "9 Rare Pieces",
      cta: "Explore B&O Atelier",
    },
    weavers: {
      image: m.spotWeavers,
      alt: "Master craftsman handloom weaver in Tangail working on ivory Muslin Jamdani silk loom with geometric floral motif weaving threads, cinematic natural beam light.",
      place: "Sonargaon · Heritage",
      name: "Bengal Master Weavers",
      tagline: "GI-Certified Tangail & Jamdani",
      blurb:
        "Hand-spun mulberry silk and heirloom botanical dyed saris and kurtas, direct from weaver guilds.",
      pieces: "11 Heirloom Pieces",
      cta: "Guild →",
    },
    studio: {
      image: m.spotStudio,
      alt: "Collection of minimalist handmade warm sand matte stoneware ceramic mugs and fluted vase on weathered teakwood tray, soft architectural shadows.",
      place: "Dhaka · Artisanal",
      name: "Studio Dhaka Living",
      tagline: "Tactile Ceramics & Stoneware",
      blurb:
        "Contemporary brutalist stoneware lamps, hand-thrown ceramics, and reclaimed brass tableware.",
      pieces: "18 Objects",
      cta: "Atelier →",
    },
  },
  directoryIntro: {
    title: "Curated Atelier Directory",
    body: "Complete verified catalog arranged alphabetically. Click any house for full atelier credentials.",
    live: "Direct Inventory Feeds Active",
  },
  stories: {
    eyebrow: "Synergy & Dialogue",
    title: "Thoughtfully Curated: Cross-Brand Stories",
    body: "Ateliers harmonize when paired with intent. Discover how international acoustic engineering pairs effortlessly with handcrafted Bengal living objects.",
    items: brandsStories,
  },
  ai: {
    badge: "Lumière AI Brand Intelligence",
    title: "Find Brands That Fit Your Aesthetic & Daily Rituals.",
    body: "Ask our autonomous concierge to cross-reference acoustic tolerances, Dhaka climate resistance, or wedding trousseau provenance across our full directory.",
    placeholder:
      "Tell Lumière AI your taste, e.g., 'I want minimalist acoustic gear that fits Dhaka traffic and monsoon weather...'",
    chips: brandsAiChips,
    previewTitle: "Comparative Synergy Analysis",
    previewBody:
      "For active noise cancellation in dense Dhaka urban environments with humidity resistance: Sony provides superior adaptive ANC algorithms and direct Banani service desks, while Bowers & Wilkins delivers unmatched timbre for classical and Rabindra Sangeet auditions.",
    previewMeta: "Synthesized from 48 verified brand specification sheets",
    previewCta: "Read Full Studio Audit →",
  },
  trust: brandsTrustPillars,
} as const;
