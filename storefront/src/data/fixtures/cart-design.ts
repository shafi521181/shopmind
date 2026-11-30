/**
 * Design/05. Shopping Cart.html — merchandising fixture for Design parity.
 * Visual Design only; not live inventory/delivery/payment facts.
 */
import { cartDesignMedia as m } from "./cart-design-media";

export type CartDesignBadgeTone = "surface" | "sale";

export type CartDesignLine = {
  id: string;
  brand: string;
  title: string;
  badge: string;
  badgeTone: CartDesignBadgeTone;
  imageUrl: string;
  imageAlt: string;
  meta: { label: string; value: string }[];
  stockLabel: string;
  qty: number;
  unitPrice: number;
  linePrice: number;
  compareAtLine?: number;
  eachNote?: string;
  eachNoteTone?: "muted" | "secondary";
};

export const cartDesignFixture = {
  title: "Your Shopping Bag",
  itemCountLabel: "3 items",
  continueLabel: "Continue Curating",
  continueHref: "/shop",
  lines: [
    {
      id: "sony-xm5",
      brand: "Sony Maison",
      title: "WH-1000XM5 Studio Wireless Noise-Cancelling Headphones",
      badge: "TECH",
      badgeTone: "surface" as const,
      imageUrl: m.itemSony,
      imageAlt:
        "Sony WH-1000XM5 wireless noise-cancelling headphones in matte platinum silver",
      meta: [
        { label: "Color", value: "Silver Platinum" },
        { label: "Coverage", value: "Official 2-Year BD Warranty" },
      ],
      stockLabel: "In Stock (Dhaka Tech Salon Hub)",
      qty: 1,
      unitPrice: 39900,
      linePrice: 39900,
      eachNote: "৳39,900 each",
      eachNoteTone: "muted" as const,
    },
    {
      id: "daypack",
      brand: "Tannery 1952",
      title: "Atelier Minimalist Daypack & Laptop Rucksack",
      badge: "ATELIER",
      badgeTone: "surface" as const,
      imageUrl: m.itemDaypack,
      imageAlt: "Warm sand oatmeal handcrafted canvas and leather daypack",
      meta: [
        { label: "Color", value: "Sand Khaki" },
        { label: "Volume", value: 'Fits 16" MacBook Pro' },
      ],
      stockLabel: "In Stock (Gulshan Dispatch Ready)",
      qty: 1,
      unitPrice: 4500,
      linePrice: 4500,
      eachNote: "৳4,500 each",
      eachNoteTone: "muted" as const,
    },
    {
      id: "lamp",
      brand: "Studio Dhaka Living",
      title: "Form & Tactile Ceramic Table Lamp",
      badge: "11% OFF",
      badgeTone: "sale" as const,
      imageUrl: m.itemLamp,
      imageAlt: "Sculptural matte ivory ceramic table lamp with pleated linen shade",
      meta: [
        { label: "Finish", value: "Matte Ivory Ceramic" },
        { label: "Cord", value: "Braided Natural Linen" },
      ],
      stockLabel: "In Stock (Dhaka Artisan Warehouse)",
      qty: 2,
      unitPrice: 3200,
      linePrice: 6400,
      compareAtLine: 7200,
      eachNote: "৳3,200 each (Save ৳800)",
      eachNoteTone: "secondary" as const,
    },
  ] satisfies CartDesignLine[],
  delivery: {
    title: "Delivery to Your Door",
    subtitle: "Real-time Dhaka & Nationwide VIP courier schedules",
    hubsBadge: "Verified Hubs",
    districts: ["Dhaka", "Chittagong", "Sylhet", "Rajshahi", "Khulna"],
    thanas: [
      "Gulshan-2 / Banani Diplomatic Enclave",
      "Dhanmondi / Lalmatia",
      "Uttara Model Town (Sec 1-14)",
      "Bashundhara R/A & Baridhara",
      "Mohakhali DOHS / Banani DOHS",
    ],
    postalDefault: "1212",
    estimateTitle: "Gulshan 3-Hour White-Glove Courier Active",
    estimateBodyPrefix: "Order within",
    estimateStrong: "1h 45m",
    estimateBodySuffix: "for complimentary delivery today by 6:00 PM.",
    shippingStruck: "৳150",
    shippingFree: "FREE",
  },
  promo: {
    title: "Have a Privilege or Promo Code?",
    offersCta: "View 2 seasonal offers",
    placeholder: "Enter gift card, ambassador or promo code",
    applyLabel: "Apply Code",
    appliedCode: "LUMIERE10",
    appliedNote: "— 10% VIP Privilege discount on artisanal home goods",
    appliedSavings: "-৳640",
  },
  ai: {
    badge: "LUMIÈRE AI SMART CART",
    context: "Contextual Cart Intelligence",
    confidence: "Confidence Score: 98%",
    title: "A Smarter Way to Complete Your Bag",
    body: "Our models analyzed your selection for hardware ecosystem compatibility, tonal palette coherence, and Dhaka transit weather resistance.",
    recEyebrow: "Dhaka Monsoon Transit Match",
    recTitle: "Hard Shell Water-Resistant Case for XM5",
    recMeta: "Nomad Atelier • Matte Graphite • ৳2,200",
    recImageUrl: m.aiCase,
    recImageAlt: "Matte graphite hard shell waterproof travel case for headphones",
    recCta: "Add to Bag",
    pills: [
      { icon: "cable", label: "Check DAC Cable Synergy" },
      { icon: "support_agent", label: "Ask Concierge About Packaging" },
      { icon: "palette", label: "Tonal Lamp Coordination" },
    ],
  },
  collection: {
    title: "Complete Your Collection",
    subtitle: "Frequently paired pieces",
    items: [
      {
        brand: "AudioQuest",
        title: "DragonFly Cobalt USB DAC",
        price: 32000,
        imageUrl: m.pairDac,
        imageAlt: "AudioQuest DragonFly Cobalt USB DAC",
      },
      {
        brand: "Monolith Craft",
        title: "Brass Cable Weight Organiser",
        price: 1800,
        imageUrl: m.pairBrass,
        imageAlt: "Solid machined brass cable organiser weight",
      },
      {
        brand: "Sylhet Botanicals",
        title: "Beeswax Taper Candles (Set of 4)",
        price: 1450,
        imageUrl: m.pairCandles,
        imageAlt: "Hand-poured Sylhet beeswax artisan taper candles",
      },
    ],
  },
  saved: {
    title: "Saved for Another Day",
    subtitle: "1 archived heirloom",
    brand: "Aarong Atelier Heritage",
    productTitle: "Obsidian Gold Handloom Jamdani Stole",
    meta: "Pure Mulberry Silk • Master Artisan Weave",
    price: 16800,
    stock: "In Stock (Limited Release)",
    imageUrl: m.savedJamdani,
    imageAlt: "Aarong Atelier heritage Jamdani stole",
    moveCta: "Move to Bag",
  },
  summary: {
    title: "Order Summary",
    unitsLabel: "4 units",
    lines: [
      { label: "Subtotal (3 items)", amount: "৳50,800", tone: "default" as const },
      {
        label: "Bag Savings (Lamp 11% Off)",
        amount: "-৳800",
        tone: "secondary" as const,
      },
      {
        label: "Promo (LUMIERE10)",
        amount: "-৳640",
        tone: "primary" as const,
        icon: "sell",
      },
      {
        label: "Estimated Shipping",
        amount: "FREE",
        tone: "shipping" as const,
        info: "Complimentary across Bangladesh above ৳3,500",
      },
      {
        label: "Estimated VAT / AIT",
        amount: "Inclusive (0% checkout added)",
        tone: "vat" as const,
      },
    ],
    totalLabel: "Estimated Total",
    total: "৳49,360",
    saveNote: "You save ৳1,440 on this curation",
    checkoutCta: "PROCEED TO CHECKOUT",
    expressLabel: "Or instant express checkout",
    express: ["bKash", "Nagad", "AMEX"],
    reassurances: [
      { icon: "verified_user", label: "100% Authentic Atelier Guarantee" },
      { icon: "payments", label: "Cash on Delivery Available (Dhaka & CTG)" },
      { icon: "published_with_changes", label: "14-Day Hassle-Free Exchange & Return" },
    ],
    conciergeTitle: "Dhaka VIP Concierge Desk",
    conciergePhone: "+880 9612 000 888 (24/7 Priority)",
    eco: "Zero-waste biodegradable packaging used for all shipments.",
  },
  trust: [
    {
      icon: "electric_bolt",
      title: "3-Hour Dhaka VIP Delivery",
      body: "Same-day expedited dispatch for Gulshan, Banani, & Dhanmondi.",
    },
    {
      icon: "lock",
      title: "Escrow Protected Payments",
      body: "bKash, Nagad, Visa, Mastercard, AMEX, and Post-delivery COD.",
    },
    {
      icon: "workspace_premium",
      title: "Atelier Authenticity",
      body: "Every item verified by official brand stewards and heritage looms.",
    },
    {
      icon: "sync",
      title: "Complimentary Exchanges",
      body: "14-day hassle-free door collection for exchanges or refunds.",
    },
  ],
};

export type CartDesignFixture = typeof cartDesignFixture;
