/**
 * Design/18.About.html — merchandising fixture for Design parity.
 */
import { aboutDesignMedia as m } from "./about-design-media";

export const aboutDesignFixture = {
  breadcrumb: [
    { label: "Home", href: "/" as string | null, current: false },
    { label: "About Us", href: null, current: false },
    { label: "Our Philosophy", href: null, current: true },
  ],
  anchors: [
    { label: "Our Story", href: "#our-story" },
    { label: "Purpose & Values", href: "#purpose" },
    { label: "The Difference", href: "#difference" },
    { label: "Responsible AI", href: "#responsible-ai" },
    { label: "Curation & Trust", href: "#trust" },
    { label: "Team & Milestones", href: "#team" },
  ],
  hero: {
    eyebrow: "The Story of ShopMind AI",
    eyebrowIcon: "all_inclusive",
    titleLead: "A More Thoughtful",
    titleItalic: "Way to Shop.",
    body: "Technology should make shopping feel simpler, clearer, and more personal. That's the calibrated experience we are building at ShopMind AI — uniting editorial rigor with responsive machine intelligence.",
    primaryCta: "Explore the Shop",
    primaryHref: "/shop",
    secondaryCta: "Discover Our Approach",
    secondaryHref: "#our-story",
    stats: [
      { value: "100%", label: "Provenance Tested", tone: "neutral" as const },
      { value: "Zero", label: "Sponsored Rank Bias", tone: "neutral" as const },
      { value: "6-Point", label: "Responsible AI Charter", tone: "primary" as const },
    ],
    imageUrl: m.heroAtelier,
    imageAlt:
      "Warm minimalist interior with stoneware, teak table, brass lamp, and mahogany headphones",
    overlayEyebrow: "Atelier Study #04",
    overlayTitle: "Tactile Acoustic Living",
    overlayIcon: "graphic_eq",
  },
  credo: {
    eyebrow: "Core Credo",
    quote:
      "“We believe finding the right product should feel less complicated — and more considered.”",
    meta: ["ShopMind AI Manifesto", "Dhaka & Global Atelier", "Established with Intention"],
  },
  story: {
    eyebrow: "Our Origin",
    title: "Built Around a Better Shopping Experience.",
    paragraphs: [
      "Online commerce today presents consumers with thousands of pages, ambiguous reviews, and endless algorithmic bidding games. Choice has multiplied exponentially, yet authentic clarity has collapsed.",
      "ShopMind AI began with a focused premise: shopping should never be a frantic exercise in deciphering manipulated rankings. We pair carefully audited material objects with intelligent contextual assistance that answers actual human questions — like “will this desk lamp cast glare on an ultra-wide monitor?” or “is this Jamdani weave suitable for humid monsoon evenings?”",
    ],
    closing:
      "We are designing an environment where technology serves comprehension, not consumption alone.",
    imageUrl: m.storyHands,
    imageAlt:
      "Artisan hands inspecting vegetable-tanned leather beside acoustic diaphragm filter",
    badgeEyebrow: "Curation Standard",
    badgeTitle: "1:12 Selectivity",
    badgeBody: "11 items vetted and declined for every piece featured",
  },
  purpose: {
    eyebrow: "Purpose & Direction",
    title: "Grounding Every Recommendation in Real Need.",
    cards: [
      {
        icon: "explore",
        iconTone: "primary" as const,
        eyebrow: "The Mission",
        title: "Intuitive Discovery, Informed Decisiveness.",
        body: "To make product discovery more intuitive and shopping decisions more informed through thoughtful design, relevant information, and intelligent assistance that operates without commercial bias.",
        foot: "Guiding daily product architecture",
        footTone: "primary" as const,
      },
      {
        icon: "visibility",
        iconTone: "secondary" as const,
        eyebrow: "The Vision",
        title: "The Premier Benchmark for Trusted Commerce.",
        body: "To create an unshakeable standard where technology actively helps discerning buyers find what genuinely fits their living context, backed by open inspection and authentic human service.",
        foot: "Our ten-year trajectory for South Asia & beyond",
        footTone: "secondary" as const,
      },
    ],
  },
  values: {
    eyebrow: "What Guides Us",
    title: "The Five Commitments.",
    blurb:
      "Every algorithmic model, catalog relationship, and interface decision is audited against these five enduring tenets.",
    guaranteeTitle: "Editorial Guarantee",
    guaranteeBody:
      "If a feature creates artificial urgency or tricks a customer into unneeded spend, it is rejected at the architecture phase.",
    items: [
      {
        n: "01",
        title: "Clarity",
        subtitle: "Unvarnished Truth",
        body: "We deliver unambiguous product specs, verified real-world limits, and exact materials without breathless commercial hyperbole or confusing technical jargon.",
      },
      {
        n: "02",
        title: "Trust",
        subtitle: "Zero Compromise",
        body: "Accurate product stock statuses, transparent all-inclusive BDT pricing with Mushak-6.3 compliance, and profound respect for our patrons' time and intellect.",
      },
      {
        n: "03",
        title: "Relevance",
        subtitle: "Context First",
        body: "Understanding who you are buying for, room acoustics, humidity tolerances in Bangladesh, and authentic utility rather than pushing dead stock inventory.",
      },
      {
        n: "04",
        title: "Simplicity",
        subtitle: "Quiet Elegance",
        body: "We dismantle the impenetrable maze of 40-checkbox filter walls. A conversational query or a visual aesthetic intent should suffice to present the exact three best options.",
      },
      {
        n: "05",
        title: "Responsibility",
        subtitle: "Privacy & Safety",
        body: "Personalization occurs on your terms with explicit toggle controls. No unsolicited telemetry tracking, no dark pattern timers, and strict cryptographic transaction safety.",
      },
    ],
  },
  difference: {
    eyebrow: "Why ShopMind AI",
    title: "Designed to Make Every Choice Easier.",
    blurb:
      "A coherent architecture integrating AI reasoning, tactile physical showrooms in Gulshan, and white-glove logistics.",
    pillars: [
      {
        icon: "chat_bubble_outline",
        title: "Intelligent Discovery",
        body: "Converse with natural language queries. Say “I need minimalist teak desk organizers” instead of wrestling faceted filters.",
        chip: "Prompt-Driven Search",
      },
      {
        icon: "psychology",
        title: "Grounded Rationales",
        body: "Every recommendation displays an explicit “Why this fits” badge detailing specific acoustic, dimension, or thermal criteria.",
        chip: "Zero Sponsored Bias",
      },
      {
        icon: "compare_arrows",
        title: "Clear Comparisons",
        body: "Parametric trade-offs side-by-side. Understand soundstage width vs. battery longevity in clear layman prose without marketing spin.",
        chip: "Direct Trade-Off Notes",
      },
      {
        icon: "local_shipping",
        title: "Seamless Service",
        body: "White-glove climate-controlled delivery in Dhaka & Chittagong, open-box inspection on delivery, and instant bKash or card escrow.",
        chip: "VIP Handover Delivery",
      },
      {
        icon: "support_agent",
        title: "Human Concierge",
        body: "One-tap escalation to live atelier specialists based at Road 11, Gulshan. Real conversation, real advice, no automated looping.",
        chip: "24/7 Atelier Desk",
      },
    ],
  },
  ai: {
    eyebrow: "Intelligence, With Intention",
    title: "Technology That Helps You Decide.",
    body: "We use machine intelligence strictly as an assistive tool to clarify options, synthesize technical specifications, and honor personal preferences — never to engineer impulse behavior.",
    studioLabel: "ShopMind AI Studio · Studio Mode",
    liveBadge: "Live Prototype",
    promptEyebrow: "Patron Natural Prompt Query",
    prompt:
      "“Find wireless over-ear headphones under ৳25,000 for long Zoom calls in a shared Dhaka flat, with warm acoustic reproduction for classical rabindra sangeet.”",
    matchBadge: "Top Verified Match · 94% Intent Fit",
    matchTitle: "AuraSound Reference One (ANC Edition)",
    matchPrice: "৳22,500",
    whyLabel: "Why this was selected:",
    whyBody:
      "Features quad beamforming microphones with local background fan cancellation (tested at 45dB ambient Gulshan background noise) and dual graphene diaphragms providing natural vocal presence.",
    tradeOff:
      "Trade-Off Notice: 280g chassis is 40g heavier than competitor models due to solid aircraft aluminum yokes.",
    source: "Source: Dhaka Acoustic Lab Telemetry & Specs",
    inspectCta: "Inspect Specification Matrix",
    principlesTitle: "Our 6 Responsible AI Principles",
    principlesBlurb: "How our algorithms are programmed, trained, and strictly circumscribed.",
    principles: [
      {
        icon: "visibility",
        title: "Understandable Recommendations",
        body: "No black-box results. The algorithm must explicitly explain which trade-offs and attributes led to every suggested item.",
      },
      {
        icon: "fact_check",
        title: "Grounded Claims",
        body: "Every technical spec is cross-referenced with manufacturer datasheets and physical lab measurements in Bangladesh.",
      },
      {
        icon: "pan_tool",
        title: "Customer Autonomy",
        body: "No automated cross-sells added to your cart, no artificial countdown scarcity timers, and no coerced upselling.",
      },
      {
        icon: "lock",
        title: "Privacy-First Personalization",
        body: "Taste profile vectors are tied to your personal vault with a one-click “Purge My AI History” option in client settings.",
      },
      {
        icon: "warning",
        title: "Honest Model Limits",
        body: "When the AI lacks verified testing data or confidence for an item, it explicitly confesses: “We have not physically tested this parameter.”",
      },
      {
        icon: "stream",
        title: "Immediate Human Handover",
        body: "With one tap, escalate from AI reasoning directly to our Gulshan atelier concierge team via WhatsApp or secure voice desk.",
      },
    ],
  },
  categories: {
    eyebrow: "Discover What Matters",
    title: "One Destination. Many Possibilities.",
    blurb:
      "A disciplined, multi-category edit curated by specialists in design, material durability, and acoustic precision.",
    items: [
      {
        imageUrl: m.catAudio,
        imageAlt: "Planar magnetic headphones on walnut stand with valve amplifier",
        eyebrow: "Acoustic Engineering",
        title: "Reference Audio & Soundstage",
        body: "Master-grade planar diaphragms, DAC amplifiers, and calibrated near-field studio monitors.",
      },
      {
        imageUrl: m.catHomeware,
        imageAlt: "Handcrafted ceramic dinnerware with brass serving spoons",
        eyebrow: "Artisanal Living",
        title: "Tactile Homeware & Vessels",
        body: "Hand-thrown stoneware, lead-free borosilicate decanters, and slow-pour tea apparatus.",
      },
      {
        imageUrl: m.catLeather,
        imageAlt: "Bridle leather messenger bag and brass pen on oak desk",
        eyebrow: "Handcrafted Objects",
        title: "Vegetable-Tanned Goods",
        body: "Full-grain leather carry goods, desk mats, and solid brass accessories built to age with patina.",
      },
      {
        imageUrl: m.catTextiles,
        imageAlt: "Handloom Jamdani fine muslin with gold zari motifs",
        eyebrow: "Heritage Craft",
        title: "Heritage Silk & Muslin Weaves",
        body: "Authenticated Jamdani, pure mulberry silk scarves, and slow-loomed Bengal textiles.",
      },
      {
        imageUrl: m.catWorkspace,
        imageAlt: "Teak standing desk with ultra-wide display and desk lamp",
        eyebrow: "Workspace Focus",
        title: "Architectural Desks & Light",
        body: "Solid timber task tables, balanced desk lamps with 98 CRI ratings, and cable management.",
      },
      {
        imageUrl: m.catFragrance,
        imageAlt: "Amber fragrance bottle and botanical candle on slate",
        eyebrow: "Olfactory & Sanctuary",
        title: "Botanical Living & Fragrance",
        body: "Cold-pressed plant essences, natural beeswax candles, and resinous agarwood room scents.",
      },
    ],
  },
  trust: {
    eyebrow: "Built On Certainty",
    title: "Confidence Should Come Standard.",
    blurb:
      "We eliminated the traditional anxieties of online shopping in Bangladesh through transparent physical and fiscal safeguards.",
    items: [
      {
        icon: "science",
        title: "Measured Telemetry",
        body: "Real-world battery tests conducted at 32°C Dhaka climate, physical weight scales, and genuine dimension clearances.",
        foot: "Lab-Verified Specs",
      },
      {
        icon: "receipt_long",
        title: "All-Inclusive BDT",
        body: "Zero checkout surprises. 100% compliant with government Mushak-6.3 VAT tax invoices and zero added card processing surcharges.",
        foot: "Guaranteed Clear Price",
      },
      {
        icon: "pin",
        title: "Verified PIN Courier",
        body: "Packages are released only upon cryptographic SMS PIN validation at your doorstep by our uniformed white-glove handlers.",
        foot: "Protected Handover",
      },
      {
        icon: "package_2",
        title: "Open-Box Inspection",
        body: "Unbox and inspect the serial seals before making cash or mobile card POS settlement. Total peace of mind before acceptance.",
        foot: "Doorstep Verification",
      },
    ],
  },
  journey: {
    eyebrow: "The Thoughtful Flow",
    title: "From Discovery to Doorstep.",
    steps: [
      {
        n: "01",
        title: "Explore",
        body: "Browse by aesthetic room mood or product collection.",
        phase: "Phase 1",
      },
      {
        n: "02",
        title: "Converse",
        body: "Refine choices using natural conversational Studio prompts.",
        phase: "Phase 2",
      },
      {
        n: "03",
        title: "Validate",
        body: "Review unbiased trade-offs, lab test notes, and warranty terms.",
        phase: "Phase 3",
      },
      {
        n: "04",
        title: "Secure Escrow",
        body: "Instant bKash, card, or Doorstep COD with full VAT invoice.",
        phase: "Phase 4",
      },
      {
        n: "05",
        title: "Handover",
        body: "Open-box inspection and direct concierge follow-up.",
        phase: "Phase 5",
      },
    ],
  },
  team: {
    eyebrow: "The Team & Architecture",
    title: "Built by People Who Care About Details.",
    blurb:
      "A cross-disciplinary team of industrial designers, machine learning researchers, and South Asian art historians.",
    members: [
      {
        imageUrl: m.teamDesign,
        imageAlt: "Editorial portrait of design leader in charcoal turtleneck",
        badge: "Design & Architecture",
        name: "[Team Member Name · Role]",
        role: "Head of Design Systems",
        bio: "Overseeing typographic rhythm, physical showroom ergonomics, and customer experience coherence across every touchpoint.",
      },
      {
        imageUrl: m.teamAi,
        imageAlt: "Portrait of ML engineering director with neural routing diagrams",
        badge: "Machine Intelligence",
        name: "[Team Member Name · Role]",
        role: "Lead AI Systems Engineer",
        bio: "Architecting natural-language intent parsing, factual constraint verification, and our privacy-first personal preference models.",
      },
      {
        imageUrl: m.teamCraft,
        imageAlt: "Portrait of provenance curator examining heritage fabric",
        badge: "Provenance & Craft",
        name: "[Team Member Name · Role]",
        role: "Director of Atelier Curation",
        bio: "Guiding direct weaver relations in Tangail and Narayanganj, acoustic hardware verification, and physical material safety testing.",
      },
    ],
    timelineEyebrow: "The Journey So Far",
    foundedLabel: "Founded [Verified Founding Date]",
    milestones: [
      {
        year: "2025",
        yearTone: "primary" as const,
        title: "Architectural Foundation",
        body: "Formulation of the Lumière Bengal design system, establishment of the Gulshan testing lab, and formalization of the 6 Responsible AI Principles.",
      },
      {
        year: "2026",
        yearTone: "primary" as const,
        title: "[Approved Milestone]",
        body: "Launch of the conversational AI Shopping Studio in Dhaka, alongside the open-box doorstep courier protocol and multi-category artisan curation.",
      },
      {
        year: "Trajectory",
        yearTone: "muted" as const,
        title: "Regional Expansion",
        body: "Extending white-glove climate courier routes to Chittagong, Sylhet, and opening the physical Atelier Experience Center in Dhaka.",
      },
    ],
  },
  cta: {
    eyebrow: "Discover ShopMind AI",
    title: "Find What Fits Your World.",
    body: "Explore a more thoughtful approach to online commerce, powered by intelligent discovery and timeless material craft.",
    primaryCta: "Explore the Shop",
    primaryHref: "/shop",
    secondaryCta: "Launch AI Concierge",
    secondaryHref: "/ai",
    address: "Road 11, Block D, Gulshan-2, Dhaka · Authorized Haute Atelier",
  },
} as const;

export type AboutDesignFixture = typeof aboutDesignFixture;
