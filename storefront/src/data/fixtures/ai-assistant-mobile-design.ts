/**
 * Design/AI Shopping Assistant Mobile.html — merchandising fixture for Design parity.
 */
import { aiAssistantMobileDesignMedia as m } from "./ai-assistant-mobile-design-media";

export const aiAssistantMobileDesignFixture = {
  session: {
    id: "Session #SM-AI-8841 · Acoustic Atelier",
    lang: "EN / বাংলা active",
    ceiling: "Ceiling: ৳15,000 BDT",
    location: "Gulshan-2 Sync",
  },
  userMessage: {
    text: "“I need wireless headphones under ৳15,000 for office Zoom calls, Dhaka commute traffic, and acoustic jazz. Must have reliable mic noise reduction and official Bangladesh warranty.”",
    meta: "11:42 AM · English & Bengali Context",
  },
  ai: {
    title: "ShopMind AI Concierge",
    subtitle: "Synthesized 29 Models",
    hubBadge: "Dhaka Hubs Sync",
    bodyBefore:
      "Analyzing 29 certified acoustic models currently stocked within our ",
    hub1: "Dhaka Central",
    bodyMid: " and ",
    hub2: "Banani Hubs",
    bodyAfter:
      ". To balance dense road clatter along Gulshan/Banani traffic corridors with articulate beamforming mics for Zoom conferences under ৳15,000, I have shortlisted 3 verified configurations featuring official Bangladesh manufacturer warranties.",
    fatigue:
      "Acoustic fatigue index safe for >6h continuous wear in humid commute conditions.",
  },
  recommendations: {
    title: "Atelier Recommendations",
    count: "3 Matches",
    swipeHint: "Swipe horizontal",
  },
  products: [
    {
      id: "sony-ch720",
      imageUrl: m.sonyCh720,
      imageAlt:
        "High-end Sony WH-CH720N over-ear wireless headphones in warm off-white finish resting on minimalist textured ivory limestone background, soft studio lighting reflecting metallic accents, editorial luxury aesthetic.",
      badge: "Best Commute ANC",
      badgeIcon: "noise_aware",
      badgeTone: "primary" as const,
      hub: "Gulshan Hub",
      brand: "Sony Atelier · Official SmartTech BD",
      name: "WH-CH720N Wireless",
      price: "৳14,900",
      comparePrice: "৳16,500" as string | null,
      savings: "10% Off" as string | null,
      savingsTone: "secondary" as const,
      specsIcon: "memory",
      specs: "V1 Processor · 192g Feather · 35h Stamina",
      blurb:
        "Integrates Sony XM5's V1 chip for mic beamforming that isolates traffic noise during Gulshan commute.",
      bagCta: "Add — ৳14,900",
      bagTone: "inverse" as const,
      compareAria: "Compare Sony WH-CH720N",
      showCompare: true,
    },
    {
      id: "ath-m20x",
      imageUrl: m.athM20x,
      imageAlt:
        "Audio-Technica ATH-M20xBT professional studio monitor wireless headphones in matte obsidian black on subtle warm beige architectural stone, natural ambient window lighting, refined premium catalog layout.",
      badge: "Jazz Reference",
      badgeIcon: "graphic_eq",
      badgeTone: "inverse" as const,
      hub: "Banani Vault",
      brand: "Audio-Technica · Official BD",
      name: "ATH-M20xBT Studio",
      price: "৳11,500",
      comparePrice: "৳12,800" as string | null,
      savings: "Save ৳1,300" as string | null,
      savingsTone: "secondary" as const,
      specsIcon: "graphic_eq",
      specs: "40mm Drivers · 60h Battery · Multipoint",
      blurb:
        "Unmatched acoustic fidelity for instrumental jazz with passive studio acoustic isolation.",
      bagCta: "Add — ৳11,500",
      bagTone: "inverse" as const,
      compareAria: "Compare Audio-Technica",
      showCompare: true,
    },
    {
      id: "linkbuds-s",
      imageUrl: m.linkBudsS,
      imageAlt:
        "Sony LinkBuds S in marbled Earth Blue finish resting in open charging case on smooth sandalwood desk, fine texture detail, soft atmospheric side illumination, luxury consumer electronics style.",
      badge: "Above Cap (+৳3,500)",
      badgeIcon: "arrow_upward",
      badgeTone: "secondary" as const,
      hub: "Express Hub",
      brand: "Sony Atelier · Premium Tier",
      name: "LinkBuds S (Earth Blue)",
      price: "৳18,500",
      comparePrice: null as string | null,
      savings: "Audiophile Upgrade" as string | null,
      savingsTone: "secondaryContainer" as const,
      specsIcon: "water_drop",
      specs: "4.8g Earbud · LDAC High-Res · IPX4",
      blurb:
        "Superlative pocketability during monsoon commute with industry-leading dynamic transparency.",
      bagCta: "Add — ৳18,500",
      bagTone: "muted" as const,
      compareAria: null as string | null,
      showCompare: false,
    },
  ],
  telemetry: {
    title: "Acoustic & Commute Telemetry",
    matrixLabel: "2-Way Matrix",
    colA: { name: "Sony CH720N", price: "৳14,900" },
    colB: { name: "ATH-M20xBT", price: "৳11,500" },
    rows: [
      {
        label: "Dhaka Traffic Mic Score",
        a: { text: "9.4 / 10 (V1 Chip)", tone: "primaryWin" as const },
        b: { text: "8.6 / 10 (Std Mic)", tone: "muted" as const },
      },
      {
        label: "Continuous Playtime",
        a: { text: "35h (ANC Active)", tone: "default" as const },
        b: { text: "60h Maximum", tone: "secondaryWin" as const },
      },
      {
        label: "Weight / Long-Wear Comfort",
        a: { text: "192g (Featherweight)", tone: "primaryText" as const },
        b: { text: "216g (Studio Build)", tone: "muted" as const },
      },
      {
        label: "Authorized Warranty",
        a: { text: "2-Year Smart Tech BD", tone: "default" as const },
        b: { text: "1-Year Int'l BD", tone: "default" as const },
      },
    ],
  },
  pivots: {
    label: "Tailored Follow-Ups",
    items: [
      {
        icon: "filter_alt",
        label: "Show options under ৳10,000",
        tone: "primary" as const,
      },
      {
        icon: "translate",
        label: "আমার বাজেট ১০,০০০ টাকা হলে কী পাবো?",
        tone: "default" as const,
        iconTone: "secondary" as const,
      },
      {
        icon: "compare_arrows",
        label: "Compare CH720N vs XM4 flagship",
        tone: "default" as const,
      },
      {
        icon: "electric_bolt",
        label: "Check Gulshan 3h Express eligibility",
        tone: "default" as const,
        iconTone: "primaryContainer" as const,
      },
    ],
  },
  composer: {
    placeholder: "Ask Lumière AI or type in বাংলা...",
    trust: "Encrypted & Authorized Post-Purchase Sync · Bespoke Protocol v4.2",
  },
} as const;
