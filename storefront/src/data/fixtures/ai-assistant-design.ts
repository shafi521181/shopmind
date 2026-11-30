/**
 * Design/09.AI Shopping Assistant.html — merchandising fixture for Design parity.
 */
import { aiAssistantDesignMedia as m } from "./ai-assistant-design-media";

export const aiAssistantDesignFixture = {
  sidebar: {
    newConversation: "New Conversation",
    searchPlaceholder: "Search sessions... (⌘K)",
    today: {
      label: "Today",
      active: {
        title: "Office Acoustics <৳15k",
        badge: "Active",
        summary: "3 models curated · Dhaka Stock",
        meta: "Active 11:42 AM",
      },
      other: {
        title: "Gulshan Residence Living Setup",
        meta: "Acoustic paneling & Hi-Fi · 2h ago",
      },
    },
    thisWeek: {
      label: "This Week",
      items: [
        {
          title: "Sony WH-1000XM5 vs Px7 S2e",
          meta: "Yesterday · Audio comparison",
        },
        {
          title: "Jamdani & Leather Anniversary",
          meta: "3 days ago · Heritage gifting",
        },
        {
          title: "Mechanical Keyboards Coding",
          meta: "5 days ago · Tactile switches",
        },
      ],
    },
    profiling: {
      title: "Neural Profiling",
      status: "Active",
      dialectLabel: "Synthesis Dialect",
      dialectValue: "EN / বাংলা",
      currencyLabel: "Currency Index",
      currencyValue: "BDT (৳)",
      escalate: "Escalate to Human Desk",
      escalateTel: "tel:+8809612000888",
    },
  },
  session: {
    id: "Session #SM-AI-8841",
    domain: "Acoustic Engineering",
    ceilingLabel: "Ceiling:",
    ceilingValue: "৳15,000 BDT",
  },
  userMessage: {
    text: "I need wireless headphones under ৳15,000 for office Zoom calls, Dhaka commute traffic, and acoustic jazz. Must have reliable mic noise reduction and official Bangladesh warranty.",
    time: "11:42 AM",
    context: "English & Bengali Context",
    name: "Ayesha Rahman",
    initials: "AR",
  },
  ai: {
    title: "ShopMind AI Concierge",
    badge: "Synthesized 29 Items",
    bodyBefore: "Analyzing 29 certified acoustic models currently stocked within our Dhaka Central and Banani Hubs. To balance dense road clatter along Gulshan/Banani traffic corridors with articulate beamforming mics for Zoom conferences under ",
    bodyHighlight: "৳15,000",
    bodyAfter:
      ", I have shortlisted 3 verified configurations featuring official Bangladesh manufacturer warranties.",
    verified: "Acoustic fatigue index rated safe for >6h continuous wear",
  },
  products: [
    {
      id: "sony-ch720",
      badge: "Best Commute ANC",
      badgeIcon: "verified",
      badgeTone: "primary" as const,
      imageUrl: m.sonyCh720,
      imageAlt:
        "High-end Sony WH-CH720N wireless noise-canceling headphones in pristine white and brushed silver finish against an architectural studio background with soft warm ivory and violet ambient lighting, luxury product photography, dramatic clean reflections.",
      brand: "Sony Atelier · Dhaka Hub",
      name: "WH-CH720N Wireless",
      price: "৳14,900",
      comparePrice: "৳16,500" as string | null,
      discount: "10% Off" as string | null,
      priceTone: "default" as const,
      capsNote: null as string | null,
      specs: ["V1 Processor", "192g Light", "35h Battery"],
      blurb:
        "Integrates Sony XM5’s V1 chip for mic beamforming that isolates rickshaw bells and car horn peaks.",
    },
    {
      id: "ath-m20x",
      badge: "Jazz Reference",
      badgeIcon: "graphic_eq",
      badgeTone: "tertiary" as const,
      imageUrl: m.athM20x,
      imageAlt:
        "Audio-Technica ATH-M20xBT professional studio monitor wireless headphones in matte charcoal black, premium studio setup with subtle warm ivory rim lighting, leather earpad details, clean minimalist aesthetic.",
      brand: "Audio-Technica · Banani Vault",
      name: "ATH-M20xBT Studio",
      price: "৳11,500",
      comparePrice: "৳12,800" as string | null,
      discount: null as string | null,
      priceTone: "default" as const,
      capsNote: null as string | null,
      specs: ["40mm Drivers", "60h Stamina", "Multipoint"],
      blurb:
        "Unmatched acoustic fidelity for instrumental jazz. Passive isolation with exceptional battery reserve.",
    },
    {
      id: "linkbuds-s",
      badge: "Above Cap",
      badgeIcon: "north_east",
      badgeTone: "secondary" as const,
      imageUrl: m.linkBudsS,
      imageAlt:
        "Sony LinkBuds S premium noise canceling earbuds in Earth Blue recycled marbleized texture, nestled in open case, floating in contemporary editorial lighting with warm ivory highlights and deep violet tones.",
      brand: "Sony Atelier · Gulshan Express",
      name: "LinkBuds S Earth Blue",
      price: "৳18,500",
      comparePrice: null as string | null,
      discount: null as string | null,
      priceTone: "secondary" as const,
      capsNote: "(+৳3,500 cap)" as string | null,
      specs: ["4.8g In-Ear", "LDAC High-Res", "IPX4 Proof"],
      blurb:
        "Superlative pocketability during monsoon commute. Wind mesh protection eliminates microphone buffering.",
    },
  ],
  comparison: {
    title: "Acoustic & Commute Telemetry",
    meta: "Calibrated for Dhaka Metro & Office",
    headers: [
      "Parametric Metric",
      "Sony WH-CH720N",
      "Audio-Technica M20xBT",
      "Sony LinkBuds S",
    ],
    rows: [
      {
        metric: "Dhaka Traffic Mic Score",
        cells: [
          { text: "9.4 / 10 (Integrated V1)", tone: "primaryDot" as const },
          { text: "8.6 / 10 (Omnidirectional)", tone: "muted" as const },
          { text: "9.2 / 10 (Mesh Shielded)", tone: "muted" as const },
        ],
      },
      {
        metric: "Continuous Battery Run",
        cells: [
          { text: "35 Hours (ANC On)", tone: "default" as const },
          { text: "60 Hours Maximum", tone: "secondaryBold" as const },
          { text: "20h with Qi Case", tone: "muted" as const },
        ],
      },
      {
        metric: "Crown Weight & Fatigue",
        cells: [
          { text: "192g (Featherweight)", tone: "primaryBold" as const },
          { text: "216g (Moderate)", tone: "default" as const },
          { text: "4.8g per earpiece", tone: "muted" as const },
        ],
      },
      {
        metric: "Warranty & Hub Dispatch",
        cells: [
          { text: "2-Year Smart Tech BD", tone: "default" as const },
          { text: "1-Year International BD", tone: "default" as const },
          { text: "2-Year Official Sony BD", tone: "default" as const },
        ],
      },
    ],
  },
  pivots: {
    label: "Patron Pivots:",
    items: [
      {
        icon: "arrow_downward",
        iconTone: "primary" as const,
        label: "Show options under ৳10,000",
      },
      {
        icon: "compare_arrows",
        iconTone: "primary" as const,
        label: "Compare CH720N vs XM4 flagship",
      },
      {
        icon: "translate",
        iconTone: "secondary" as const,
        label: "আমার বাজেট ১০,০০০ টাকা হলে কী পাবো?",
      },
      {
        icon: "local_shipping",
        iconTone: "primary" as const,
        label: "Check Gulshan 3h Express eligibility",
      },
    ],
  },
  composer: {
    placeholder:
      "Ask about acoustic tolerance, Dhaka climate protection, or type in বাংলা...",
    trust:
      "ShopMind AI verifies Dhaka retail ledgers & live warranty status. No hallucinations.",
    sendHint: "Press ↵ to send",
  },
  inspector: {
    eyebrow: "Atelier Telemetry",
    title: "Inspected Piece",
    imageUrl: m.inspected,
    imageAlt:
      "Sony WH-CH720N over-ear headphones isolated in high key lighting with pure white and silver finish, studio luxury product shot, angled 45 degrees highlighting cushioned headband and acoustic mesh earcups.",
    rotateLabel: "Interactive 360°",
    name: "Sony WH-CH720N",
    stock: "In Stock",
    subtitle: "Dual V1 Studio Over-Ear · White/Silver Edition",
    price: "৳14,900",
    priceMeta: "BDT · Gulshan Atelier Hub",
    blueprintTitle: "Acoustic Blueprint",
    metrics: [
      {
        label: "Crown Load Factor",
        value: "192g (Zero Crown Strain)",
        bar: 25,
        valueTone: "default" as const,
      },
      {
        label: "ANC Attenuation (20 Levels)",
        value: "V1 Dual Sensor",
        bar: 88,
        valueTone: "default" as const,
      },
      {
        label: "Dhaka Transit Shielding",
        value: "Optimal (Traffic/Wind)",
        bar: null as number | null,
        valueTone: "secondary" as const,
      },
    ],
    addToBag: "Add to Shopping Bag — ৳14,900",
    audition: "Schedule In-Home VIP Audition",
    synergy: {
      title: "Atelier Curation Synergy",
      save: "Save ৳800",
      imageUrl: m.walnutStand,
      imageAlt:
        "Handcrafted solid walnut wood studio headphone stand with sculptural curved arch, resting on minimal warm ivory background.",
      name: "Studio Neat Walnut Stand",
      price: "+৳4,200 (Bundle Special)",
    },
    guarantees: [
      { icon: "verified", text: "100% Genuine Provenance · Smart Technologies BD" },
      {
        icon: "inventory_2",
        text: "Open-Box Doorstep Verification before payment",
      },
      { icon: "swap_horiz", text: "7-Day Frictionless Atelier Exchange" },
    ],
  },
} as const;
